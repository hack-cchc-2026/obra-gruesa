// When report_usage posts to agent-status. One MCP server process is one agent session.
export const USAGE_INTERVAL_MS = 30 * 60 * 1000;
export const USAGE_CHANGE_POINTS = 5;

// windows: the measured quota windows of this call. last: { at, windows } of this session's last
// post, or undefined. Returns why nothing is posted, or undefined to post.
export function usageSkipReason(windows, last, now) {
  if (!windows.length) return "Nothing posted to agent-status: no quota window was measured.";
  if (!last || now - last.at >= USAGE_INTERVAL_MS) return;
  const changed = windows.some((window) => {
    const before = last.windows.find((entry) => entry.window_minutes === window.window_minutes);
    return !before
      || Math.abs(window.used_percent - before.used_percent) >= USAGE_CHANGE_POINTS
      || (before.resets_at !== undefined && now >= before.resets_at * 1000);
  });
  if (changed) return;
  const next = new Date(last.at + USAGE_INTERVAL_MS).toISOString();
  return `Nothing posted to agent-status: this session reported ${Math.round((now - last.at) / 60000)} minutes ago and no window changed by ${USAGE_CHANGE_POINTS} points or reset. Next regular report after ${next}.`;
}
