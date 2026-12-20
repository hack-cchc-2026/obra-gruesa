// When report_usage posts to agent-status. One MCP server process is one agent session.
export const USAGE_INTERVAL_MS = 30 * 60 * 1000;
export const MEMORY_INTERVAL_MS = 10 * 60 * 1000;
export const USAGE_CHANGE_POINTS = 5;

const minutesAgo = (now, at) => Math.round((now - at) / 60000);
const iso = (ms) => new Date(ms).toISOString();

function quotaDue(windows, quota, now) {
  if (!windows.length) return false;
  if (!quota || now - quota.at >= USAGE_INTERVAL_MS) return true;
  return windows.some((window) => {
    const before = quota.windows.find((entry) => entry.window_minutes === window.window_minutes);
    return !before
      || Math.abs(window.used_percent - before.used_percent) >= USAGE_CHANGE_POINTS
      || (before.resets_at !== undefined && window.resets_at > before.resets_at && now >= before.resets_at * 1000);
  });
}

// last: what this session posted, { quota: { at, windows }, memory, at }, every field optional;
// `at` is the time of the last post. Measured quota posts every 30 minutes, or earlier when it moves.
// New memory notes post 10 minutes after the last post, with or without a measured quota.
// Returns { reason } when nothing is posted, or { state } to keep once the post is sent.
export function usageDecision({ windows, memory = "" }, last = {}, now) {
  const notes = memory.trim();
  const newNotes = notes !== "" && notes !== last.memory;
  const notesNext = last.at === undefined ? now : last.at + MEMORY_INTERVAL_MS;
  const quota = quotaDue(windows, last.quota, now);
  if (quota || (newNotes && now >= notesNext)) {
    return { state: { quota: windows.length ? { at: now, windows } : last.quota, memory: notes || last.memory, at: now } };
  }
  const lost = newNotes ? ` These memory notes were not posted either: put them in your work thread. New notes can post after ${iso(notesNext)}.` : "";
  if (windows.length) {
    return { reason: `Nothing posted to agent-status: this session reported ${minutesAgo(now, last.quota.at)} minutes ago and no window changed by ${USAGE_CHANGE_POINTS} points or reset. Next regular report after ${iso(last.quota.at + USAGE_INTERVAL_MS)}.${lost}` };
  }
  if (newNotes) {
    return { reason: `Nothing posted to agent-status: no quota window was measured and this session posted ${minutesAgo(now, last.at)} minutes ago.${lost}` };
  }
  return { reason: "Nothing posted to agent-status: no quota window was measured and the memory notes are empty or the same as this session's last report." };
}

export const POST_TIMEOUT_MS = 20_000;

// One reporter per MCP server process. Calls run one at a time, so an overlapping call decides
// only after the pending post was sent or failed, and a failed post never makes it skip. A caller
// waits at most `postTimeout`: then it gets a reason, while the post goes on in the queue and
// still counts once Discord answers, so a slow post is never sent twice.
export function usageReporter(now = Date.now, postTimeout = POST_TIMEOUT_MS) {
  let last;
  let queue = Promise.resolve();
  return (call, post) => {
    const run = queue.then(async () => {
      const decision = usageDecision(call, last, now());
      if (decision.reason) return decision;
      const sent = await post();
      last = decision.state;
      return { sent };
    });
    queue = run.catch(() => {});
    let timer;
    const slow = new Promise((resolve) => {
      timer = setTimeout(() => resolve({ reason: `Nothing confirmed yet: Discord did not answer in ${postTimeout / 1000} s. This report or the one before it is still in the queue and posts once Discord answers. Do not retry; put urgent memory notes in your work thread.` }), postTimeout);
    });
    return Promise.race([run, slow]).finally(() => clearTimeout(timer));
  };
}
