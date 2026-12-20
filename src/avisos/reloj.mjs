// Injectable clock and Chile-time scheduling helpers for D6 avisos.
export const DEFAULT_TZ = "America/Santiago";

export function createRealClock(store) {
  let baseSceneMs = null;
  let baseWallMs = Date.now();

  function syncBase() {
    const raw = store?.now?.();
    const parsed = raw ? Date.parse(raw) : NaN;
    if (Number.isFinite(parsed)) {
      const saved = store?.meta?.()?.avisos_clock;
      if (saved && saved.scene_ms === parsed && Number.isFinite(saved.wall_ms)) {
        baseSceneMs = saved.scene_ms;
        baseWallMs = saved.wall_ms;
      } else if (baseSceneMs !== parsed || store?.setMeta) {
        baseSceneMs = parsed;
        baseWallMs = Date.now();
        store?.setMeta?.({ avisos_clock: { scene_ms: baseSceneMs, wall_ms: baseWallMs } });
      }
      return baseSceneMs + Math.max(0, Date.now() - baseWallMs);
    }
    return Date.now();
  }

  return {
    nowMs: () => syncBase(),
    nowIso: () => new Date(syncBase()).toISOString(),
    schedule(targetMs, fn) {
      const delay = Math.max(0, targetMs - syncBase());
      const timer = setTimeout(() => {
        Promise.resolve(fn()).catch((err) => console.error("[avisos] timer error:", err));
      }, delay);
      timer.unref?.();
      return () => clearTimeout(timer);
    },
  };
}

export function createFakeClock(initialIso) {
  let currentMs = typeof initialIso === "number" ? initialIso : Date.parse(initialIso);
  if (!Number.isFinite(currentMs)) throw new Error(`Invalid initial time: ${initialIso}`);
  const timers = new Set();

  return {
    nowMs: () => currentMs,
    nowIso: () => new Date(currentMs).toISOString(),
    schedule(targetMs, fn) {
      const entry = { targetMs, fn, cancelled: false };
      timers.add(entry);
      return () => {
        entry.cancelled = true;
        timers.delete(entry);
      };
    },
    async advanceBy(ms) {
      return this.advanceTo(currentMs + ms);
    },
    async advanceTo(target) {
      const dest = typeof target === "string" ? Date.parse(target) : target;
      if (!Number.isFinite(dest)) throw new Error(`Invalid target time: ${target}`);
      while (true) {
        const due = [...timers]
          .filter((t) => !t.cancelled && t.targetMs <= dest)
          .sort((a, b) => a.targetMs - b.targetMs);
        if (!due.length) break;
        const next = due[0];
        timers.delete(next);
        if (next.targetMs > currentMs) currentMs = next.targetMs;
        await next.fn();
      }
      if (dest > currentMs) currentMs = dest;
    },
    pendingCount: () => timers.size,
  };
}

function tzParts(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date(ms));
  const get = (t) => Number(parts.find((p) => p.type === t)?.value || 0);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour") % 24,
    minute: get("minute"),
    second: get("second"),
  };
}

// Converts a wall-clock date/time in `timeZone` to its UTC epoch ms.
function zonedToUtcMs({ year, month, day, hour, minute }, timeZone) {
  let guess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  for (let i = 0; i < 3; i++) {
    const p = tzParts(guess, timeZone);
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, 0);
    const wanted = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
    const diff = wanted - asUtc;
    if (diff === 0) break;
    guess += diff;
  }
  return guess;
}

export function parseHora(hora) {
  if (typeof hora !== "string") return null;
  const m = hora.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute, normalized: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}` };
}

export function nextTimeInTz(nowMs, hora, timeZone = DEFAULT_TZ) {
  const parsed = parseHora(hora);
  if (!parsed) throw new Error("hora debe tener formato HH:MM");
  const cur = tzParts(nowMs, timeZone);
  let targetMs = zonedToUtcMs(
    { year: cur.year, month: cur.month, day: cur.day, hour: parsed.hour, minute: parsed.minute },
    timeZone,
  );
  if (targetMs <= nowMs) {
    const nextDay = new Date(Date.UTC(cur.year, cur.month - 1, cur.day + 1));
    targetMs = zonedToUtcMs(
      {
        year: nextDay.getUTCFullYear(),
        month: nextDay.getUTCMonth() + 1,
        day: nextDay.getUTCDate(),
        hour: parsed.hour,
        minute: parsed.minute,
      },
      timeZone,
    );
  }
  return { ms: targetMs, iso: new Date(targetMs).toISOString(), hora: parsed.normalized };
}
