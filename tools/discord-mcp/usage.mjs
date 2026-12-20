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

// last: what this session posted, { quota: { at, windows }, memory, memoryOnlyAt }, every field optional.
// Returns { reason } when nothing is posted, or { state } to keep once the post is sent.
export function usageDecision({ windows, memory = "" }, last = {}, now) {
  const notes = memory.trim();
  const newNotes = notes !== "" && notes !== last.memory;
  const notesNext = last.memoryOnlyAt === undefined ? now : last.memoryOnlyAt + MEMORY_INTERVAL_MS;
  const quota = quotaDue(windows, last.quota, now);
  // With a measured quota, new notes wait for the next quota report; alone, they post every 10 minutes.
  if (quota || (!windows.length && newNotes && now >= notesNext)) {
    return { state: {
      quota: windows.length ? { at: now, windows } : last.quota,
      memory: notes || last.memory,
      memoryOnlyAt: quota ? last.memoryOnlyAt : now,
    } };
  }
  if (windows.length) {
    const notesLater = newNotes ? " New memory notes go with that report." : "";
    return { reason: `Nothing posted to agent-status: this session reported ${minutesAgo(now, last.quota.at)} minutes ago and no window changed by ${USAGE_CHANGE_POINTS} points or reset. Next regular report after ${iso(last.quota.at + USAGE_INTERVAL_MS)}.${notesLater}` };
  }
  if (newNotes) {
    return { reason: `Nothing posted to agent-status: no quota window was measured and this session posted memory notes ${minutesAgo(now, last.memoryOnlyAt)} minutes ago. New memory notes can post after ${iso(notesNext)}.` };
  }
  return { reason: "Nothing posted to agent-status: no quota window was measured and the memory notes are empty or the same as this session's last report." };
}

// One reporter per MCP server process. Calls run one at a time, so an overlapping call decides
// only after the pending post was sent or failed, and a failed post never makes it skip.
export function usageReporter(now = Date.now) {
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
    return run;
  };
}
