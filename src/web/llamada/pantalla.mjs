// Keeps the phone's screen on with the Screen Wake Lock API. Safari on iOS keeps the lock in Home
// Screen web apps only from 18.4 (MDN browser-compat-data).
export function screenKeeper(nav, doc, onChange) {
  let lock = null;
  let pending = false;

  async function request() {
    if (!nav.wakeLock || doc.visibilityState !== "visible" || lock || pending) return;
    pending = true;
    try {
      lock = await nav.wakeLock.request("screen");
      lock.addEventListener("release", () => { lock = null; onChange(false); });
      onChange(true);
    } catch (err) {
      console.warn("Wake Lock:", err.message);
      onChange(false);
    } finally {
      pending = false;
    }
  }

  doc.addEventListener("visibilitychange", () => {
    if (doc.visibilityState === "visible") request();
  });
  return { request };
}
