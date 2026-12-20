// Shared by every page: keeps a live copy of the store and formats Chile time.
// Usage: const live = await Live.connect(); live.onChange((state, event) => render(state));
(function () {
  const TZ = "America/Santiago";

  function apply(state, ev) {
    if (ev.type === "reset") return null;
    if (ev.table === "meta") { state.meta = ev.row; return state; }
    const rows = state[ev.table] || (state[ev.table] = []);
    const i = rows.findIndex((r) => r.id === ev.row.id);
    if (i < 0) rows.push(ev.row); else rows[i] = ev.row;
    return state;
  }

  async function connect() {
    let state = await (await fetch("/api/state")).json();
    const subs = [];
    const es = new EventSource("/api/events");
    es.addEventListener("change", async (msg) => {
      const ev = JSON.parse(msg.data);
      const next = apply(state, ev);
      state = next || (await (await fetch("/api/state")).json());
      subs.forEach((fn) => fn(state, ev));
    });
    return {
      get state() { return state; },
      onChange(fn) { subs.push(fn); fn(state, null); },
      post: (path, body) => fetch(path, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}),
      }).then((r) => r.json()),
      patch: (path, body) => fetch(path, {
        method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}),
      }).then((r) => r.json()),
    };
  }

  const fmt = (opts) => new Intl.DateTimeFormat("es-CL", { timeZone: TZ, ...opts });
  const hour = (iso) => (iso ? fmt({ hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso)) : "");
  const day = (iso) => (iso ? fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date(iso)) : "");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const byId = (rows, id) => (rows || []).find((r) => r.id === id) || null;

  window.Live = { connect, hour, day, esc, byId, TZ };
})();
