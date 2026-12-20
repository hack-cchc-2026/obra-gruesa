import { scheduleHtml } from "./holguras.js";

const received = new Intl.DateTimeFormat("es-CL", {
  timeZone: "America/Santiago", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
});

export function cardSources({ change, evidence, sources, obra, itemId, frame, time, observed }) {
  const list = [];
  if (frame) list.push({ tipo: "video", titulo: `Video · cuadro ${time}`, media: frame, texto: observed });
  const item = obra.items.find(i => i.id === itemId);
  const front = obra.fronts.find(f => f.id === change.front_id);
  for (const f of sources.fuentes) {
    const matches = evidence.filter(e => e.fuente_id === f.id);
    const planning = sources.planificacion?.fuente_id === f.id ? sources.planificacion.items : [];
    const context = (f.tipo === "gantt" && item) || planning.some(p => p.item_id === itemId)
      || (f.id === "plano-a02" && front?.floor?.includes("2"))
      || (f.id === "oc-0412" && (change.constraint_id === "R01" || ["P01", "P02"].includes(itemId)));
    if (!matches.length && !context) continue;
    list.push({ ...f, planning, matches, context: !matches.length });
  }
  if (item && !list.some(f => f.tipo === "gantt")) {
    list.push({ tipo: "gantt", titulo: "Programa de la obra", simulado: true, context: true });
  }
  return list;
}

export function sourceLines(list, { esc, icon }) {
  return list.map((f, i) => {
    const type = { video: "video", whatsapp: "whatsapp", foto: "camera" }[f.tipo] || "doc";
    return `<li><button type="button" data-source="${i}" aria-haspopup="dialog">${icon(type, 18)}
      <span>${esc(f.titulo)}${f.recibido_at ? ` · ${received.format(new Date(f.recibido_at))}` : ""}
      ${f.simulado ? '<em class="sim-tag">Simulado</em>' : ""}</span>${icon("arrowRight", 16)}</button></li>`;
  });
}

function content(f, { obra, esc }) {
  const author = obra.actors.find(a => a.id === f.autor_id);
  const meta = [f.simulado ? author?.role : author?.name, f.chat, f.archivo, f.recibido_at && received.format(new Date(f.recibido_at))];
  let body = `<small>${meta.filter(Boolean).map(esc).join(" · ")}</small>`;
  if (f.formato === "audio") {
    body += f.media ? `<audio controls preload="none" src="${esc(f.media)}"></audio>` : "<p>Audio sin archivo adjunto</p>";
    if (f.transcripcion) body += `<b>Transcripción · ${esc(f.duracion_s)} s</b><p>${esc(f.transcripcion)}</p>`;
  } else if (f.media) {
    body += `<img src="${esc(f.media)}" alt="${esc(f.titulo)}">`;
  }
  if (f.texto) body += `<p>${esc(f.texto)}</p>`;
  if (f.resumen) body += `<p>${esc(f.resumen)}</p>`;
  if (["orden_compra", "plano"].includes(f.tipo) && !f.media) body += "<small>Solo se dispone del resumen del documento.</small>";
  for (const e of f.matches ?? []) {
    if (e.texto && e.texto !== f.texto && e.texto !== f.transcripcion) body += `<p>Lectura del agente · ${esc(e.texto)}</p>`;
  }
  for (const p of f.planning ?? []) {
    const item = obra.items.find(i => i.id === p.item_id);
    body += `<p><b>${esc(item?.name)}</b><br>${esc(p.meta)}</p>`;
  }
  if (f.tipo === "gantt") {
    body += scheduleHtml(obra, null, { esc }).chart;
    body += "<h4>Avance informado</h4>" + obra.items.filter(i => i.reported_progress != null)
      .map(i => `<p>${esc(i.name)} · ${esc(i.reported_progress)} %</p>`).join("");
  }
  return body;
}

export function openSources(list, index, options) {
  const dialog = document.createElement("dialog");
  dialog.className = "source-panel";
  dialog.setAttribute("aria-label", "Fuentes del cambio");
  dialog.innerHTML = `<header><b>Fuentes del cambio · ${list.length}</b>
    <form method="dialog"><button aria-label="Cerrar fuentes">Cerrar ×</button></form></header>
    <div class="source-feed" tabindex="0">${list.map((f, i) => `<article>
      <small>${i+1} de ${list.length}${f.context ? " · Contexto" : ""}${f.simulado ? " · Simulado" : ""}</small>
      <h3>${options.esc(f.titulo)}</h3>${content(f, options)}</article>`).join("")}</div>`;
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
