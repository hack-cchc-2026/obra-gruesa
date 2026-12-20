import { nombreFuente, textoFuente } from "./fuentes.js";
export { textoFuente };

const received = new Intl.DateTimeFormat("es-CL", {
  timeZone: "America/Santiago", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
});
const dateLabel = iso => new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "short", timeZone: "UTC" });

export function cardSources({ change, evidence, sources, obra, itemId, frame, video, time, observed }) {
  const list = [];
  if (video) list.push({ tipo: "video", formato: "video", titulo: "Video del recorrido", media: video, poster: frame, texto: frame ? observed : null, context: !frame });
  else if (frame) list.push({ tipo: "video", titulo: `Cuadro del recorrido · ${time}`, media: frame, texto: observed });
  const item = obra.items.find(i => i.id === itemId);
  const front = obra.fronts.find(f => f.id === change.front_id);
  for (const f of sources.fuentes) {
    const matches = evidence.filter(e => e.fuente_id === f.id);
    // Only the part of a long source that concerns this card: its task in the plan, its row in the Gantt.
    const planning = sources.planificacion?.fuente_id === f.id ? sources.planificacion.items.filter(p => p.item_id === itemId) : [];
    const context = (f.tipo === "gantt" && item) || planning.some(p => p.item_id === itemId)
      || (f.id === "plano-a02" && front?.floor?.includes("2"))
      || (f.id === "oc-0412" && (change.constraint_id === "R01" || ["P01", "P02"].includes(itemId)));
    if (!matches.length && !context) continue;
    list.push({ ...f, planning, matches, context: !matches.length, ...(f.tipo === "gantt" && { item }) });
  }
  if (item && !list.some(f => f.tipo === "gantt")) {
    list.push({ tipo: "gantt", titulo: "Programa de la obra", simulado: true, context: true, item });
  }
  return list;
}

export function sourceLines(list, { esc, icon }) {
  return list.map((f, i) => {
    const type = { video: "video", whatsapp: "whatsapp", foto: "camera" }[f.tipo] || "doc";
    return `<li><button type="button" data-source="${i}" aria-haspopup="dialog">${icon(type, 18)}
      <span>${esc(nombreFuente(f.titulo))}${f.recibido_at ? ` · ${received.format(new Date(f.recibido_at))}` : ""}</span>${icon("arrowRight", 16)}</button></li>`;
  });
}

// The partida's row of the Gantt, never the whole programme.
function ganttRow(item, { obra, esc }) {
  const name = id => obra.items.find(i => i.id === id)?.name ?? "Partida sin nombre";
  const dates = item.start === item.end ? dateLabel(item.start) : `${dateLabel(item.start)} al ${dateLabel(item.end)}`;
  const before = item.depends_on ?? [];
  return `<dl class="source-facts">
    <dt>Partida</dt><dd>${esc(item.name)}</dd>
    <dt>Fechas</dt><dd>${dates}</dd>
    <dt>Avance informado</dt><dd>${item.reported_progress == null ? "Sin informar" : `${esc(item.reported_progress)} %`}</dd>
    <dt>Predecesoras</dt><dd>${before.length ? before.map(id => esc(name(id))).join("<br>") : "Ninguna"}</dd>
  </dl>`;
}

export function sourceContent(f, { obra, esc }) {
  const author = obra.actors.find(a => a.id === f.autor_id);
  const meta = [f.simulado ? author?.role : author?.name, f.chat, nombreFuente(f.archivo), f.recibido_at && received.format(new Date(f.recibido_at))];
  let body = `<small>${meta.filter(Boolean).map(esc).join(" · ")}</small>`;
  if (f.formato === "audio") {
    body += f.media ? `<audio controls preload="none" src="${esc(f.media)}"></audio>` : "<p>Audio sin archivo adjunto</p>";
    if (f.transcripcion) body += `<b>Transcripción · ${esc(f.duracion_s)} s</b><p>${esc(f.transcripcion)}</p>`;
  } else if (f.formato === "video" && f.media) {
    const poster = f.poster ? ' poster="' + esc(f.poster) + '"' : "";
    body += '<video controls playsinline preload="metadata" src="' + esc(f.media) + '"' + poster + '></video>';
  } else if (f.media) {
    body += `<img src="${esc(f.media)}" alt="${esc(nombreFuente(f.titulo))}">`;
  }
  if (f.texto) body += `<p>${esc(f.texto)}</p>`;
  if (f.resumen && !["gantt", "planificacion"].includes(f.tipo)) body += `<p>${esc(textoFuente(f.resumen))}</p>`;
  for (const e of f.matches ?? []) {
    if (e.texto && e.texto !== f.texto && e.texto !== f.transcripcion) body += `<p>Lectura del agente · ${esc(textoFuente(e.texto))}</p>`;
  }
  for (const p of f.planning ?? []) {
    const item = obra.items.find(i => i.id === p.item_id);
    body += `<dl class="source-facts"><dt>Tarea de hoy</dt><dd>${esc(item?.name)}</dd><dt>Meta</dt><dd>${esc(p.meta)}</dd></dl>`;
  }
  if (f.tipo === "gantt" && f.item) body += ganttRow(f.item, { obra, esc });
  return body;
}

export function openSources(list, index, options) {
  const dialog = document.createElement("dialog");
  dialog.className = "source-panel";
  dialog.setAttribute("aria-label", "Fuentes del cambio");
  dialog.innerHTML = `<header><b>Fuentes del cambio · ${list.length}</b>
    <form method="dialog"><button aria-label="Cerrar fuentes">Cerrar ×</button></form></header>
    <div class="source-feed" tabindex="0">${list.map((f, i) => `<article>
      <small>${i+1} de ${list.length}${f.context ? " · Contexto" : ""}</small>
      <h3>${options.esc(nombreFuente(f.titulo))}</h3>${sourceContent(f, options)}</article>`).join("")}</div>`;
  document.body.append(dialog);
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  dialog.addEventListener("keydown", e => e.stopPropagation());
  dialog.addEventListener("click", e => {
    if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) dialog.close();
  });
  dialog.showModal();
  const feed = dialog.querySelector(".source-feed");
  const selected = feed.children[index];
  feed.scrollTop = selected.offsetTop;
  feed.focus({ preventScroll: true });
}
