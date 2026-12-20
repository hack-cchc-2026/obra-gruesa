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

// One reporter per MCP server process, with the last post of each scope (the provider: one
// account's quota bucket). Calls run one at a time, so an overlapping call decides only after the
// pending post was sent or failed, and a failed post never makes it skip. The post itself is bounded:
// each Discord request times out (rest.mjs) and its retries are capped.
export function usageReporter(now = Date.now) {
  const lastBy = new Map();
  let queue = Promise.resolve();
  return (call, post) => {
    const key = call.scope ?? "";
    const run = queue.then(async () => {
      const decision = usageDecision(call, lastBy.get(key), now());
      if (decision.reason) return decision;
      const sent = await post();
      lastBy.set(key, decision.state);
      return { sent };
    });
    // The caller gets the error from `run`; the queue only needs to move on.
    queue = run.then(() => undefined, () => undefined);
    return run;
  };
}
