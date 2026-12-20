// /wsp/<actor_id>: the simulated WhatsApp chat where the oficina técnica's messages land.
(async function () {
  const { esc, byId, hour, TZ } = Live;
  const actorId = decodeURIComponent(location.pathname.split("/").filter(Boolean)[1] || "");
  const live = await Live.connect();
  const chat = document.getElementById("chat");
  const initials = (name) => String(name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("");
  const dayLabel = (iso) => new Intl.DateTimeFormat("es-CL", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
  let seen = 0;

  function render(s) {
    const actor = byId(s.actors, actorId);
    document.querySelector(".back").innerHTML = Icon("back", 22);
    document.getElementById("ava").textContent = initials(actor?.name);
    document.getElementById("name").textContent = actor?.name || "Contacto sin nombre";
    document.getElementById("role").textContent = actor ? [actor.role_label, actor.company].filter(Boolean).join(" · ") : "";
    const rows = s.messages.filter((m) => m.chat_id === actorId).sort((a, b) => a.at.localeCompare(b.at));
    if (!rows.length) {
      chat.innerHTML = `<p class="empty">Aquí verás los mensajes que envíe la oficina técnica desde la revisión de mañana.</p>`;
      return;
    }
    let lastDay = "";
    chat.innerHTML = rows.map((m, n) => {
      const day = dayLabel(m.at);
      const sep = day !== lastDay ? `<div class="day">${esc(day)}</div>` : "";
      lastDay = day;
      const mine = m.from_id === s.meta.owner_id;
      return `${sep}<div class="msg ${mine ? "out" : "in"} ${n >= seen ? "new" : ""}"><span class="sr">${mine ? "Oficina técnica" : esc(actor?.name)}. </span><span class="txt">${esc(m.text)}</span><span class="meta">${esc(hour(m.at))}${mine ? Icon("checks", 16, "tick") : ""}</span>
      </div>`;
    }).join("");
    seen = rows.length;
    chat.scrollTop = chat.scrollHeight;
  }

  live.onChange((s, ev) => {
    if (ev && ev.type !== "reset" && !["messages", "actors", "meta"].includes(ev.table)) return;
    render(s);
  });
})();
