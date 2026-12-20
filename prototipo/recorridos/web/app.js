// Recorridos: one page, six beats in one flow. Everything on screen comes from /api/estado and the
// SSE stream /api/eventos; motion only starts when an event brings data.

/* ---------- Icons (24×24 stroke, same set as the maqueta) ---------- */
const ICON_PATHS = {
  tower: '<path d="M9 22l1.2-9h3.6L15 22"/><path d="M7 13h10"/><path d="M8 13l-1-5h10l-1 5"/><path d="M6 8h12"/><path d="M12 8V5"/><path d="M9.5 3.5a3.5 3.5 0 0 1 5 0"/>',
  video: '<path d="M23 7l-7 5 7 5z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
  arrowDown: '<path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/>',
  arrowRight: '<path d="M5 12h14"/><path d="M12 5l7 7-7 7"/>',
  back: '<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>',
  arrowUp: '<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/>',
  arrows: '<path d="M8 7l-5 5 5 5"/><path d="M16 7l5 5-5 5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
  eyeoff: '<path d="M17.9 17.9A10 10 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.1-5.9"/><path d="M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="M1 1l22 22"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  stairs: '<path d="M3 21h5v-5h5v-5h5V6h3"/>',
  bed: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  whatsapp: '<path d="M3 21l1.7-4.6A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c0 2.5 2.5 5 5 5l1.2-1.3-1.8-1-.8.6a4 4 0 0 1-2-2l.6-.8-1-1.8z" fill="currentColor" stroke="none"/>',
  send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
};
const icon = (name, size = 18) =>
  `<svg class="ico-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ""}</svg>`;
const ticksSvg = (double) =>
  `<svg width="17" height="11" viewBox="0 0 17 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6l3 3 6-7"/>${double ? '<path d="M7 9l1 0.6L14 2"/>' : ""}</svg>`;

/* ---------- Helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const parseDay = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const dayLabel = (iso, month = false) => { const d = parseDay(iso); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}${month ? " " + MONTHS[d.getUTCMonth()] : ""}`; };
const addDays = (iso, n) => new Date(parseDay(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
const diffDays = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);
const clockNow = () => new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
const clockOf = (iso) => new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
const mmss = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
const fileForT = (t) => `t${String(t / 2 + 1).padStart(3, "0")}.jpg`;
const frameUrl = (wid, file) => `/api/recorridos/${wid}/frames/${file}`;
const confWord = (c) => (c >= 0.8 ? "alta" : c >= 0.6 ? "media" : "baja");
const initials = (name) => name.split(" ").map((w) => w[0]).slice(0, 2).join("");

const STATE_LABEL = { sin_empezar: "Sin empezar", en_curso: "En curso", terminado: "Terminado", bloqueado: "Bloqueado", no_visto: "No visto", cumplida: "Cumplida", pendiente: "Pendiente" };
const VERDICT = {
  avance: { label: "Avance", color: "#4fdc96", dot: "var(--green)" },
  sin_cambio: { label: "Sin cambio", color: "#ffb547", dot: "var(--amber)" },
  fuera_de_programa: { label: "Fuera de programa", color: "#f2b705", dot: "var(--hazard)" },
  retroceso: { label: "Retroceso", color: "#ff7b6f", dot: "var(--red)" },
  no_visto: { label: "No visto", color: "#9d988f", dot: "var(--ink-4)" },
};
const MARK = {
  cumplido: { glyph: "✓", word: "cumplido", color: "var(--green)" },
  no_cumplido: { glyph: "✗", word: "no cumplido", color: "var(--red)" },
  sin_evidencia: { glyph: "?", word: "sin evidencia", color: "var(--ink-3)" },
  adelantado: { glyph: icon("arrowUp", 20), word: "adelantado", color: "var(--blue)" },
  en_plazo: { glyph: "●", word: "en plazo", color: "var(--green)" },
  fuera_de_programa: { glyph: "★", word: "fuera de programa", color: "var(--hazard)" },
};
const SEEN_FILL = { cumplido: "var(--green)", no_cumplido: "var(--red)", adelantado: "var(--blue)", en_plazo: "var(--green)" };
const STATUS = {
  en_riesgo: { label: "En riesgo", kc: "var(--red)", ink: "var(--red-ink)" },
  confirmar: { label: "Confirmar", kc: "var(--amber)", ink: "var(--amber-ink)" },
  listo: { label: "Listo", kc: "var(--green)", ink: "var(--green-ink)" },
};
const REASON = {
  acceso_bloqueado: { label: "Acceso bloqueado", icon: "stairs" },
  restriccion_pendiente: { label: "Restricción pendiente", icon: "doc" },
  sin_evidencia: { label: "Sin evidencia", icon: "eyeoff" },
  doble_asignacion: { label: "Doble asignación", icon: "users" },
  adelantado_baja_confianza: { label: "Confirmar con foto", icon: "camera" },
};
// Furnished bedrooms only count as the state of their frente; their frames are never highlighted.
const AUTO_ADVANCE = !new URLSearchParams(location.search).has("sinavance");
const BEDROOM_FRONTS = new Set(["F06", "F07", "F08"]);

/* ---------- State ---------- */
const S = {
  obra: null, prev: null, modulos: {},
  run: null, frames: [], total: 0, extracted: false,
  readIdx: 0, batches: 0, obs: [], frontHits: new Set(),
  front_states: null, changes: null, plan_update: null, manana: null,
  seguimiento: [], aceptado: null,
  synced: false, here: 1, cmpSel: null, cardIdx: 0, phone: null, entered: {},
  upload: null,
};
let byId = {};
const front = (id) => byId.fronts[id];
const item = (id) => byId.items[id];
const actor = (id) => byId.actors[id];
const constraint = (id) => byId.constraints[id];
const change = (id) => S.changes?.find((c) => c.id === id);
const planItem = (id) => S.plan_update?.items.find((i) => i.id === id);

/* ---------- Marks: corners drawn with stroke-dashoffset, pulsing outline, dim outside, callout ---------- */
function marksHtml(box, w, h, { label, sub, anim = true, align = "left", relative = false } = {}) {
  if (!box) return "";
  const m = 0.012;
  const x = clamp(box[0] - m, 0, 1) * w + 3, y = clamp(box[1] - m, 0, 1) * h + 3;
  const bw = Math.min((box[2] + 2 * m) * w, w - x - 3), bh = Math.min((box[3] + 2 * m) * h, h - y - 3);
  const L = clamp(Math.min(bw, bh) * 0.24, 10, 46);
  const corners = [
    `M${x} ${y + L}V${y}H${x + L}`, `M${x + bw - L} ${y}H${x + bw}V${y + L}`,
    `M${x + bw} ${y + bh - L}V${y + bh}H${x + bw - L}`, `M${x + L} ${y + bh}H${x}V${y + bh - L}`,
  ];
  let html = `<svg class="marks ${anim ? "anim" : "live"}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
    <path class="dim" d="M0 0H${w}V${h}H0Z M${x} ${y}h${bw}v${bh}h${-bw}Z"/>
    <rect class="outline" x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6"/>
    ${corners.map((d) => `<path class="corner" style="--len:${2 * L + 2}" d="${d}"/>`).join("")}
  </svg>`;
  if (label) {
    const above = y > 70;
    const length = (n, span) => relative ? `${n / span * 100}%` : `${n}px`;
    const pos = above ? `bottom:${length(h - y + 10, h)}` : `top:${length(y + 12, h)}`;
    const side = align === "right" ? `right:${length(clamp(w - x - bw + (above ? 0 : 12), 8, w * 0.14), w)};text-align:right` : `left:${length(clamp(x + (above ? 0 : 12), 8, w * 0.14), w)}`;
    html += `<div class="callout ${anim ? "anim" : ""}" style="${pos};${side}"><b>${esc(label)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div>`;
  }
  return html;
}

function shotHtml(ref, w, h, { color = VERDICT.avance.color, label, sub, anim = true, frontId, cls = "", noMarks = false, align } = {}) {
  const style = `width:${w}px;height:${h}px;--mc:${color}`;
  if (!ref || !ref.frame) return `<div class="shot nofoto ${cls}" style="${style}">${frontId === "F09" ? "El recorrido no pasa por la oficina 7" : "Sin cuadro del recorrido"}</div>`;
  if (BEDROOM_FRONTS.has(frontId)) return `<div class="shot nofoto ${cls}" style="${style}"><span>${icon("bed", 22)}<br>${esc(front(frontId).name)}: estado del frente, cuadro no destacado</span></div>`;
  return `<div class="shot ${cls}" style="${style}"><img src="${frameUrl(ref.walkthrough_id, ref.frame)}" alt="" draggable="false">${noMarks ? "" : marksHtml(ref.box, w, h, { label, sub, anim, align })}</div>`;
}

function changeLabel(c, side = "after") {
  if (side === "before") return { label: STATE_LABEL[c.from] || c.from, sub: null };
  const sub = `confianza ${confWord(c.confidence)}`;
  if (c.kind === "restriccion") return { label: constraint(c.constraint_id)?.description || "Restricción cumplida", sub };
  if (c.kind === "fuera_de_programa") return { label: `Fuera de programa · ${front(c.front_id).name}`, sub };
  if (c.kind === "partida") return { label: `${item(c.item_id).name} · ${STATE_LABEL[c.to].toLowerCase()}`, sub };
  return { label: `${front(c.front_id).name} · ${STATE_LABEL[c.to]?.toLowerCase()}`, sub };
}
const changeTitle = (c) =>
  c.kind === "restriccion" ? constraint(c.constraint_id).description
  : c.kind === "fuera_de_programa" ? `Piso nuevo en el ${front(c.front_id).name.toLowerCase().replace("hall", "hall")}`
  : c.item_id ? item(c.item_id).name : front(c.front_id).name;
const isHero = (c) => c.before?.frame && c.after?.frame && c.after.box && !BEDROOM_FRONTS.has(c.front_id);
const hasRedactedDescription = (c) => c.observed_before === "" || c.observed_after === "";
const canInspect = (c) => isHero(c) || hasRedactedDescription(c);
const observationText = (observed) => observed === "" ? "Sin descripción pública" : observed;

/* ---------- Plano of the nine frentes (schematic from the maqueta radar, not to scale) ---------- */
const FLOORS = [
  { name: "1er piso", w: 14, h: 12 },
  { name: "Oficinas", w: 7, h: 12 },
  { name: "2º piso", w: 12.5, h: 12 },
];
const ROOMS = [
  { f: 0, x: 0, y: 0, w: 7, h: 6.5 }, { f: 0, x: 7, y: 0, w: 7, h: 4.5 },
  { f: 0, id: "F03", x: 7, y: 4.5, w: 2.4, h: 5.5, stairs: true, vertical: true },
  { f: 0, id: "F01", x: 9.4, y: 4.5, w: 4.6, h: 5.5 },
  { f: 0, id: "F02", x: 0, y: 6.5, w: 7, h: 5.5 },
  { f: 0, x: 7, y: 10, w: 7, h: 2 },
  { f: 1, id: "F09", x: 0, y: 0, w: 4, h: 5 }, { f: 1, x: 4, y: 0, w: 3, h: 5 }, { f: 1, x: 0, y: 5, w: 7, h: 3.5 }, { f: 1, x: 0, y: 8.5, w: 7, h: 3.5 },
  { f: 2, id: "F08", x: 0, y: 0, w: 4.2, h: 5 }, { f: 2, id: "F07", x: 4.2, y: 0, w: 4.3, h: 5 }, { f: 2, x: 8.5, y: 0, w: 4, h: 5 },
  { f: 2, id: "F06", x: 0, y: 5, w: 4.2, h: 7 }, { f: 2, id: "F05", x: 4.2, y: 5, w: 4.3, h: 4 },
  { f: 2, id: "F03", x: 4.2, y: 9, w: 2.4, h: 3, stairs: true, vertical: true, upper: true },
  { f: 2, x: 6.6, y: 9, w: 1.9, h: 3 },
  { f: 2, id: "F04", x: 8.5, y: 5, w: 4, h: 2.6 }, { f: 2, x: 8.5, y: 7.6, w: 4, h: 4.4, void: true },
];
const PLAN_STATUS = {
  bloqueado: { priority: 6, color: "#ff8378" },
  pendiente: { priority: 5, color: "#ffba65" },
  sin_empezar: { priority: 4, color: "#ffba65" },
  en_curso: { priority: 3, color: "#8bbcff" },
  cumplida: { priority: 2, color: "#6edf9e" },
  terminado: { priority: 2, color: "#6edf9e" },
  no_visto: { priority: 1, color: "#a2aebd" },
};
const plan = { view: "2d", nav: "orbit", level: 0, selected: "F01", scene: null, loading: false, evidenceButton: null,
  modelRequest: 0, showModel: true, hasModel: false, period: "r2", placing: false };
const planRooms = () => ROOMS.filter((r) => r.f === plan.level);

function planStatus(id, states = S.front_states) {
  let status = "no_visto";
  for (const reading of states || []) {
    if (reading.front_id === id && PLAN_STATUS[reading.state]?.priority > PLAN_STATUS[status].priority) status = reading.state;
  }
  const base = PLAN_STATUS[status];
  if (!states) return S.frontHits.has(id)
    ? { label: "Leyendo", color: "#8bbcff" }
    : { label: "Sin lectura", color: base.color };
  return { label: STATE_LABEL[status], color: base.color };
}
function planEvidence(reading) {
  return !BEDROOM_FRONTS.has(reading.front_id) && reading.state !== "no_visto" && reading.frame && Number.isFinite(reading.frame_t);
}
function planLabelLines(r) {
  const name = front(r.id).name;
  if (r.stairs) return [name];
  const split = name.lastIndexOf(" ", 14);
  return name.length > 14 && split > 0 ? [name.slice(0, split), name.slice(split + 1)] : [name];
}
function planoSvg() {
  const { w, h } = FLOORS[plan.level];
  const margin = 0.65;
  return `<svg viewBox="${-margin} ${-margin} ${w + 2 * margin} ${h + 2 * margin}" aria-label="${FLOORS[plan.level].name}, plano esquemático">
    <defs><pattern id="plan-hatch" width=".32" height=".32" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V.32" stroke="#506074" stroke-width=".05"/></pattern></defs>
    ${planRooms().map((r) => {
      const { x, y, w, h, id } = r;
      const cx = x + w / 2, cy = y + h / 2;
      const status = id && planStatus(id);
      const label = id ? planLabelLines(r) : r.void ? ["Vacío"] : [];
      const attrs = id ? `data-plan-front="${id}" role="button" tabindex="0" aria-pressed="${plan.selected === id}" aria-label="${esc(front(id).name)}, ${status.label}" style="--room-tone:${status.color}"` : "";
      const stairs = r.stairs ? Array.from({ length: 10 }, (_, i) => `<path class="plan-tread" d="M${x + .18} ${y + (i + 1) * h / 11}h${w - .36}"/>`).join("") : "";
      return `<g ${attrs}><rect class="plan-room ${r.void ? "plan-void" : ""}" x="${x + .06}" y="${y + .06}" width="${w - .12}" height="${h - .12}"/>${stairs}
        <g ${r.vertical ? `transform="rotate(-90 ${cx} ${cy})"` : ""}>
          ${id ? `<circle class="plan-dot" cx="${cx}" cy="${cy - .53}" r=".115"/>` : ""}
          ${label.map((line, i) => `<text x="${cx}" y="${cy + .12 + i * .55}">${esc(line)}</text>`).join("")}
        </g></g>`;
    }).join("")}
  </svg>`;
}
function renderPlanDetail() {
  const detail = $("#plan-detail");
  const selected = front(plan.selected);
  const { color, label } = planStatus(plan.selected);
  const readings = (S.front_states || []).filter((reading) => reading.front_id === plan.selected);
  detail.innerHTML = `<div class="plan-detail-head"><div><span class="plan-kicker">Frente</span><h3>${esc(selected.name)}</h3></div>
    <span class="plan-badge" style="--room-tone:${color}">${label}</span></div>
    ${readings.length ? `<ul>${readings.map((reading, idx) => {
      const name = constraint(reading.constraint_id)?.description || item(reading.item_id)?.name || (reading.kind === "fuera_de_programa" ? "Fuera de programa" : "Estado del frente");
      const state = PLAN_STATUS[reading.state];
      return `<li><div><b>${esc(name)}</b><small style="color:${state?.color || "inherit"}">${STATE_LABEL[reading.state] || "Sin estado"}</small></div>
        ${planEvidence(reading) ? `<button type="button" data-plan-evidence="${idx}">Ver ${mmss(reading.frame_t)}</button>` : ""}</li>`;
    }).join("")}</ul>` : `<p>${S.front_states ? "No hay observaciones de este frente." : "El estado aparece al terminar la lectura del recorrido."}</p>`}`;
}
function updatePlanReadings() {
  const seen = [...S.frontHits].filter((id) => (S.front_states || S.obs).some((o) => o.front_id === id && o.state !== "no_visto")).length;
  $("#plan-sum").textContent = `${seen} de ${S.obra.fronts.length} frentes vistos`;
  for (const g of $$("#plano-leer [data-plan-front]")) {
    const { label, color } = planStatus(g.dataset.planFront);
    g.style.setProperty("--room-tone", color);
    g.setAttribute("aria-label", `${front(g.dataset.planFront).name}, ${label}`);
  }
  plan.scene?.update();
  renderPlanDetail();
}
function closePlanMedia() {
  const media = $("#plan-media");
  media.hidden = true;
  media.replaceChildren();
}
function selectPlanFront(id) {
  const changed = plan.selected !== id;
  plan.selected = id;
  for (const g of $$("#plano-leer [data-plan-front]")) g.setAttribute("aria-pressed", String(g.dataset.planFront === id));
  plan.scene?.update();
  if (changed) {
    closePlanMedia();
    renderPlanDetail();
  }
}
function showPlanEvidence(trigger) {
  const idx = Number(trigger.dataset.planEvidence);
  const reading = S.front_states?.filter((o) => o.front_id === plan.selected)[idx];
  if (!reading || !planEvidence(reading) || !S.run) return;
  const media = $("#plan-media");
  plan.evidenceButton = trigger;
  media.hidden = false;
  media.innerHTML = `<div class="plan-detail-head"><h3>Evidencia · ${mmss(reading.frame_t)}</h3><button type="button" data-plan-close>Cerrar</button></div>
    <p>${esc(observationText(reading.observed))}</p><div class="plan-evidence">
      <img alt="Cuadro del recorrido a los ${mmss(reading.frame_t)}" src="${frameUrl(S.run.id, reading.frame)}">
    </div>`;
  media.scrollIntoView({ block: "nearest" });
  $("[data-plan-close]", media).focus({ preventScroll: true });
}
function showPlanLevel(level) {
  plan.level = level;
  if (!planRooms().some((r) => r.id === plan.selected)) plan.selected = planRooms().find((r) => r.id).id;
  $("#plano-leer").innerHTML = planoSvg();
  for (const button of $$("[data-plan-level]")) button.setAttribute("aria-pressed", String(Number(button.dataset.planLevel) === level));
  plan.scene?.setLevel(FLOORS[level], planRooms());
  if (plan.view === "3d" && !plan.scene?.hasSplat()) refreshPlanModel();
  closePlanMedia();
  renderPlanDetail();
}
function loadPlanScene() {
  return import("./plan-scene.js");
}
async function loadPlanMesh(url) {
  const { GLTFLoader } = await import("/vendor/addons/loaders/GLTFLoader.js");
  return (await new GLTFLoader().loadAsync(url)).scene;
}
async function loadSplatViewpoints(base, files) {
  if (!files.includes("paradas.json")) return [];
  const response = await fetch(`${base}/paradas.json`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const poses = await response.json();
  const isVector = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  if (!Array.isArray(poses) || !poses.every((p) => isVector(p?.position) && isVector(p?.direction)
    && Math.hypot(...p.direction) > 0 && (p.up === undefined || isVector(p.up)))) {
    throw new Error("Paradas de la reconstrucción no válidas");
  }
  const orient = ([x, y, z], scale = 1) => [x / scale, -y / scale, -z / scale];
  return poses.map(({ position, direction, up }) => ({
    position: orient(position), direction: orient(direction, Math.hypot(...direction)), up: up && orient(up),
  }));
}
async function showPlanView(view, entry) {
  plan.view = view;
  for (const button of $$("[data-plan-view]")) button.setAttribute("aria-pressed", String(button.dataset.planView === view));
  $("#plano-leer").hidden = view !== "2d";
  $("#plan-3d").hidden = view !== "3d";
  if (view === "3d" && !plan.scene && !plan.loading) {
    plan.loading = true;
    try {
      const { createPlanScene } = await loadPlanScene();
      plan.scene = createPlanScene($("#plan-scene"), {
        select: selectPlanFront,
        selected: () => plan.selected,
        label: (id) => front(id).name,
        status: planStatus,
        enterWalk: () => { setPlanPlacing(false); if (plan.nav !== "walk") setPlanMode("walk"); },
      });
      plan.scene.setLevel(FLOORS[plan.level], planRooms());
      plan.scene.setMode(plan.nav);
      $(".plan-nav").hidden = false;
    } catch (error) {
      console.warn("No se pudo abrir el plano 3D", error);
      $("#plan-hint").textContent = "No se pudo abrir el 3D. Puedes revisar los frentes en el plano 2D.";
      $(".plan-nav").hidden = $(".plan-move").hidden = true;
    } finally {
      plan.loading = false;
    }
  }
  plan.scene?.setPlacing(plan.placing);
  plan.scene?.setVisible(plan.view === "3d");
  if (plan.view === "3d") {
    const refresh = refreshPlanModel();
    if (entry) {
      plan.scene?.placeAt(entry.x, entry.y);
      $("#plan-scene canvas")?.focus({ preventScroll: true });
    }
    await refresh;
  } else {
    $("#plan-periods").hidden = true;
    $("#plan-source").textContent = "Esquema no a escala";
  }
}
function renderPlanNavigation() {
  const walking = plan.nav === "walk";
  $(".plan-move").hidden = !walking;
  for (const button of $$("[data-model-move]")) button.hidden = !plan.hasModel;
  $(".plan-route").hidden = !walking || !plan.scene?.hasRoute();
  $("#plan-hint").textContent = plan.placing ? "Elige un punto del suelo para entrar"
    : !walking ? "Arrastra para girar · Rueda para acercar"
    : plan.hasModel ? "Pulsa para avanzar · Arrastra para mirar"
    : "Arrastra para mirar · Flechas o WASD para caminar";
}
function setPlanPlacing(placing) {
  plan.placing = placing;
  $("[data-plan-pegman]").setAttribute("aria-pressed", String(placing));
  $(".plan-wrap").classList.toggle("is-placing", placing);
  plan.scene?.setPlacing(placing);
  renderPlanNavigation();
}
function setPlanMode(mode) {
  plan.nav = mode;
  for (const button of $$("[data-plan-nav]")) button.setAttribute("aria-pressed", String(button.dataset.planNav === mode));
  plan.scene?.setMode(mode);
  renderPlanNavigation();
  if (mode === "walk") $("#plan-scene canvas")?.focus({ preventScroll: true });
}
async function placeFromPlan(target, event) {
  const level = plan.level;
  const rooms = planRooms();
  let room, point;
  if (event) {
    const matrix = $("#plano-leer svg")?.getScreenCTM();
    if (!matrix) return;
    point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    room = rooms.find((r) => !r.void && point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h);
  } else {
    room = rooms.find((r) => r.id === target.dataset.planFront);
    if (room) point = { x: room.x + room.w / 2, y: room.y + room.h / 2 };
  }
  if (!room) return;
  try {
    const { canStandOnPlan } = await loadPlanScene();
    if (plan.view !== "2d" || plan.level !== level || !canStandOnPlan(rooms, point.x, point.y)) return;
  } catch (error) {
    console.warn("No se pudo abrir el plano 3D", error);
    return;
  }
  setPlanPlacing(false);
  if (room.id) selectPlanFront(room.id);
  plan.showModel = false;
  setPlanMode("walk");
  await showPlanView("3d", point);
}
async function refreshPlanModel() {
  if (!plan.scene) return;
  const request = ++plan.modelRequest;
  const button = $("[data-plan-source]");
  const source = $("#plan-source");
  const id = S.run?.id === "r2" ? plan.period : S.run?.id;
  $("#plan-periods").hidden = plan.view !== "3d" || S.run?.id !== "r2";
  plan.scene.setModel(null);
  plan.hasModel = false;
  renderPlanNavigation();
  button.hidden = true;
  source.textContent = "Esquema no a escala";
  if (!id || plan.view !== "3d") return;
  const base = `/api/recorridos/${id}/modelos`;
  const floor = `piso-${plan.level}.glb`;
  try {
    const response = await fetch(base);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { files } = await response.json();
    if (request !== plan.modelRequest || plan.view !== "3d") return;
    const candidates = ["modelo.spz", "modelo.ply", floor, "modelo.glb"].filter((name) => files.includes(name));
    if (!candidates.length) {
      source.textContent = "Reconstrucción no disponible · Esquema no a escala";
      return;
    }
    button.hidden = false;
    button.textContent = plan.showModel ? "Ver esquema" : "Ver reconstrucción";
    if (!plan.showModel) return;
    source.textContent = "Cargando reconstrucción…";
    for (const [index, name] of candidates.entries()) {
      try {
        const splat = !name.endsWith(".glb");
        const aligned = name === floor;
        const poses = splat ? await loadSplatViewpoints(base, files) : undefined;
        if (request !== plan.modelRequest || plan.view !== "3d") return;
        const url = `${base}/${name}`;
        const scene = await (splat ? plan.scene.loadSplat(url) : loadPlanMesh(url));
        if (request !== plan.modelRequest || plan.view !== "3d") {
          plan.scene.disposeModel(scene);
          return;
        }
        plan.scene.setModel(scene, aligned, poses);
        plan.hasModel = true;
        renderPlanNavigation();
        source.textContent = aligned
          ? "Reconstrucción alineada al plano · Caminar sin colisiones"
          : "Reconstrucción parcial · Caminar sin colisiones · Frentes en el esquema";
        return;
      } catch (error) {
        if (request !== plan.modelRequest || plan.view !== "3d") return;
        if (index === candidates.length - 1) throw error;
        console.warn(`No se pudo abrir ${name}`, error);
      }
    }
  } catch (error) {
    if (request !== plan.modelRequest || plan.view !== "3d") return;
    console.warn("No se pudo abrir la reconstrucción", error);
    plan.showModel = false;
    button.textContent = "Ver reconstrucción";
    source.textContent = "Reconstrucción no disponible · Esquema no a escala";
  }
}
function initPlan() {
  $("#plan-levels").innerHTML = [0, 2, 1].map((i) => `<button type="button" data-plan-level="${i}">${FLOORS[i].name}</button>`).join("");
  $(".plan-wrap").addEventListener("click", (event) => {
    if (plan.placing && plan.view === "2d" && event.target.closest("#plano-leer svg")) {
      placeFromPlan(null, event);
      return;
    }
    const target = event.target.closest("[data-plan-view],[data-plan-period],[data-plan-pegman],[data-plan-route],[data-plan-level],[data-plan-front],[data-plan-nav],[data-plan-source],[data-plan-evidence],[data-plan-close],[data-move]");
    if (!target) return;
    if (target.dataset.planView) showPlanView(target.dataset.planView);
    else if (target.dataset.planLevel) showPlanLevel(Number(target.dataset.planLevel));
    else if (target.dataset.planPeriod) {
      plan.period = target.dataset.planPeriod;
      plan.showModel = true;
      for (const button of $$("[data-plan-period]")) button.setAttribute("aria-pressed", String(button === target));
      refreshPlanModel();
    }
    else if (target.matches("[data-plan-pegman]")) setPlanPlacing(!plan.placing);
    else if (target.dataset.planRoute) plan.scene?.followRoute(Number(target.dataset.planRoute));
    else if (target.dataset.planFront) selectPlanFront(target.dataset.planFront);
    else if (target.dataset.planEvidence !== undefined) showPlanEvidence(target);
    else if (target.dataset.planSource !== undefined) {
      plan.showModel = !plan.showModel;
      refreshPlanModel();
    }
    else if (target.dataset.move) plan.scene?.step(target.dataset.move);
    else if (target.dataset.planClose !== undefined) {
      closePlanMedia();
      plan.evidenceButton?.focus({ preventScroll: true });
      if (window.matchMedia("(min-width: 961px)").matches) $(".plan-wrap").scrollTop = 0;
      else plan.evidenceButton?.scrollIntoView({ block: "nearest" });
    }
    else if (target.dataset.planNav) {
      setPlanPlacing(false);
      setPlanMode(target.dataset.planNav);
    }
  });
  $("#plano-leer").addEventListener("keydown", (event) => {
    if (event.target.dataset.planFront && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      if (plan.placing) placeFromPlan(event.target);
      else selectPlanFront(event.target.dataset.planFront);
    }
  });
  const pegman = $("[data-plan-pegman]");
  pegman.addEventListener("dragstart", (event) => {
    event.dataTransfer.setData("text/plain", "recorrido");
    setPlanPlacing(true);
  });
  pegman.addEventListener("dragend", () => setPlanPlacing(false));
  for (const zone of [$("#plano-leer"), $("#plan-scene")]) {
    zone.addEventListener("dragover", (event) => { if (plan.placing) event.preventDefault(); });
    zone.addEventListener("drop", (event) => {
      if (!plan.placing || event.dataTransfer.getData("text/plain") !== "recorrido") return;
      event.preventDefault();
      if (plan.view === "2d") placeFromPlan(null, event);
      else plan.scene?.goToDestination(event);
    });
  }
  showPlanLevel(plan.level);
}

/* ---------- Rail ---------- */
const BEATS = ["Subir", "Leer", "Comparar", "Programa", "Mañana", "Seguir"];
function renderRail() {
  const n = S.frames.length;
  const read = S.front_states ? "done" : S.batches ? "live" : "";
  const status = [
    { s: S.extracted ? "done" : S.run ? "live" : "", t: S.extracted ? `${n} cuadros` : S.run ? `${n} de ${S.total || "…"}` : "esperando video" },
    { s: read, t: S.front_states ? `${S.obs.length} lecturas` : S.batches ? `${S.readIdx} de ${n} leídos` : "" },
    { s: S.changes ? "done" : "", t: S.changes ? `${S.changes.filter((c) => c.verdict !== "no_visto").length} cambios` : "" },
    { s: S.plan_update ? (S.aceptado ? "done" : "live") : "", t: S.plan_update ? (S.aceptado ? "aceptado" : `${S.plan_update.items.filter((i) => i.mark).length + S.plan_update.unplanned.length} sellos`) : "" },
    { s: S.manana ? "done" : "", t: S.manana ? `${S.manana.filter((m) => ["en_riesgo", "confirmar"].includes(m.status)).length} riesgos` : "" },
    { s: S.seguimiento.length ? (S.seguimiento.every((m) => m.reply) ? "done" : "live") : "", t: S.seguimiento.length ? `${S.seguimiento.length} ${S.seguimiento.length === 1 ? "enviado" : "enviados"}` : "" },
  ];
  $("#rail").innerHTML = BEATS.map((b, i) => `<button class="step ${status[i].s} ${S.here === i + 1 ? "here" : ""}" data-goto="${i + 1}">
      <span class="n">${status[i].s === "done" ? icon("check", 14) : i + 1}</span><span class="t"><b>${b}</b><small>${status[i].t || "&nbsp;"}</small></span></button>`).join("");
}
function goto(n) { $(`#b${n}`).scrollIntoView({ behavior: "smooth" }); }

/* ---------- Beat 1: Subir ---------- */
const PER_ROW = 20;
function filmRows(el, count) {
  el.innerHTML = "";
  for (let i = 0; i < count; i += PER_ROW) {
    const row = document.createElement("div");
    row.className = "film-row";
    for (let j = i; j < Math.min(i + PER_ROW, count); j++) row.insertAdjacentHTML("beforeend", `<div class="tile slot" data-i="${j}"></div>`);
    el.appendChild(row);
  }
}
function renderPrevFilm() {
  const el = $("#film-prev");
  el.classList.add("prev");
  filmRows(el, S.prev.frames.length);
  S.prev.frames.forEach((f, i) => { const t = el.querySelector(`[data-i="${i}"]`); t.classList.remove("slot"); t.innerHTML = `<img src="${frameUrl(S.prev.id, f.file)}" alt="" loading="lazy">`; });
  const secs = S.prev.frames.at(-1).t + 2;
  $("#prev-meta").textContent = `${dayLabel(S.prev.date, true)} · ${S.prev.frames.length} cuadros · ${mmss(secs)} min`;
}
function addTodayFrame(f, total, animate) {
  const el = $("#film-today");
  if (!el.querySelector(".film-row") || (total && el.querySelectorAll(".tile").length < total)) filmRows(el, Math.max(total || 0, S.frames.length));
  let tile = el.querySelector(`[data-i="${S.frames.length - 1}"]`);
  if (!tile) { filmRows(el, S.frames.length); S.frames.forEach((fr, i) => fillTile(el.querySelector(`[data-i="${i}"]`), fr, false)); return; }
  fillTile(tile, f, animate);
}
function fillTile(tile, f, animate) {
  tile.classList.remove("slot");
  tile.innerHTML = `<img src="${frameUrl(S.run.id, f.file)}" alt="">`;
  if (animate) tile.classList.add("drop-in");
}
function setDrop(stateCls, { file, bar, msg, small } = {}) {
  const d = $("#drop");
  d.className = `drop ${stateCls}`;
  if (file !== undefined) $("#busy-file").innerHTML = file;
  if (bar !== undefined) $("#busy-bar").style.width = `${bar}%`;
  if (msg !== undefined) $("#busy-msg").innerHTML = `${msg}${small ? `<small>${small}</small>` : ""}`;
}
function uploadFile(file) {
  if (!file) return;
  const mb = (file.size / 1e6).toFixed(1).replace(".", ",");
  setDrop("busy", { file: `<b>${esc(file.name)}</b><span>${mb} MB</span>`, bar: 0, msg: "Subiendo el video", small: "0 %" });
  const xhr = new XMLHttpRequest();
  S.upload = { name: file.name, mb };
  xhr.open("POST", `/api/recorridos?nombre=${encodeURIComponent(file.name)}`);
  xhr.upload.onprogress = (e) => { if (e.lengthComputable) { const p = Math.round((100 * e.loaded) / e.total); setDrop("busy", { bar: p, msg: "Subiendo el video", small: `${p} %` }); } };
  xhr.upload.onload = () => setDrop("busy cutting", { bar: 0, msg: "Cortando en cuadros con ffmpeg", small: "" });
  xhr.onload = () => { if (xhr.status >= 300) failure(JSON.parse(xhr.responseText).mensaje); };
  xhr.onerror = () => failure("No se pudo subir el video. Revisa que el servidor siga corriendo.");
  xhr.send(file);
}
async function useExample() {
  setDrop("busy cutting", { file: `<b>Recorrido de ejemplo</b><span>video 2, cuadros ya cortados</span>`, bar: 0, msg: "Cargando cuadros", small: "" });
  const r = await fetch("/api/recorridos/ejemplo", { method: "POST" });
  if (!r.ok) failure((await r.json()).mensaje);
}
function failure(msg) {
  const t = $("#toast");
  t.className = "toast";
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(failure.timer);
  failure.timer = setTimeout(() => (t.hidden = true), 7000);
}

/* ---------- Beat 2: Leer ---------- */
function renderMosaic() {
  $("#mosaic").innerHTML = S.frames.map((f, i) => `<div class="m-tile" data-i="${i}"><img src="${frameUrl(S.run.id, f.file)}" alt=""></div>`).join("");
}
function scanShow(frameT, obs) {
  const img = $("#scan-img");
  img.src = frameUrl(S.run.id, fileForT(frameT));
  $("#scan-t").textContent = mmss(frameT);
  const el = $("#scan-marks");
  if (!obs || !obs.box || BEDROOM_FRONTS.has(obs.front_id)) { el.innerHTML = ""; return; }
  const w = 390, h = 693;
  el.innerHTML = marksHtml(obs.box, w, h, { label: obsLabel(obs), sub: `${front(obs.front_id).name} · confianza ${confWord(obs.confidence)}`, relative: true });
  el.style.setProperty("--mc", obs.state === "en_curso" ? VERDICT.sin_cambio.color : VERDICT.avance.color);
}
function obsLabel(o) {
  if (o.kind === "restriccion") return `${constraint(o.constraint_id)?.description} · ${STATE_LABEL[o.state].toLowerCase()}`;
  if (o.kind === "partida") return `${item(o.item_id).name} · ${STATE_LABEL[o.state].toLowerCase()}`;
  if (o.kind === "fuera_de_programa") return `Fuera de programa · ${o.observed}`;
  return `${front(o.front_id).name} · ${o.observed}`;
}
let scanTimer = null;
function startBatchScan() {
  clearInterval(scanTimer);
  if (S.front_states || S.readIdx >= S.frames.length) return;
  const batch = S.frames.slice(S.readIdx, S.readIdx + 8);
  const totalBatches = Math.ceil(S.frames.length / 8);
  $("#scanner").className = "scanner reading";
  $("#scan-state").textContent = `Leyendo ${mmss(batch[0].t)} a ${mmss(batch.at(-1).t)}`;
  $("#scan-batch").textContent = `Lote ${S.batches + 1} de ${totalBatches}`;
  $$(".m-tile.reading").forEach((t) => t.classList.remove("reading"));
  batch.forEach((_, k) => $(`.m-tile[data-i="${S.readIdx + k}"]`)?.classList.add("reading"));
  let k = 0;
  const tick = () => { scanShow(batch[k % batch.length].t); k++; };
  tick();
  scanTimer = setInterval(tick, 190);
}
function onLote({ frames, observaciones }, live) {
  clearInterval(scanTimer);
  S.batches++;
  for (const t of frames) {
    const i = S.frames.findIndex((f) => f.t === t);
    const tile = $(`.m-tile[data-i="${i}"]`);
    tile?.classList.remove("reading");
    tile?.classList.add("read");
  }
  S.readIdx = Math.max(S.readIdx, S.frames.findIndex((f) => f.t === frames.at(-1)) + 1);
  for (const o of observaciones) {
    S.obs.push(o);
    const i = S.frames.findIndex((f) => f.t === o.frame_t);
    $(`.m-tile[data-i="${i}"]`)?.classList.add("hit");
    addObs(o, live);
    hitFront(o.front_id, live);
  }
  updatePlanReadings();
  updateReadCounts();
  const best = observaciones.filter((o) => o.box && !BEDROOM_FRONTS.has(o.front_id)).sort((a, b) => b.confidence - a.confidence)[0];
  if (best && live) {
    $("#scanner").className = "scanner";
    $("#scan-state").textContent = `${front(best.front_id).name}: ${STATE_LABEL[best.state].toLowerCase()}`;
    scanShow(best.frame_t, best);
    setTimeout(() => { if (!S.front_states) startBatchScan(); }, 1100);
  } else if (live) startBatchScan();
  renderRail();
}
function addObs(o, live) {
  const feed = $("#feed");
  const shot = BEDROOM_FRONTS.has(o.front_id) || !o.box
    ? `<div class="shot nofoto" style="width:54px;height:96px;border-radius:6px">${icon(BEDROOM_FRONTS.has(o.front_id) ? "bed" : "eyeoff", 20)}</div>`
    : shotHtml({ walkthrough_id: S.run.id, frame: fileForT(o.frame_t), box: o.box }, 54, 96, { anim: false, frontId: o.front_id, color: o.state === "en_curso" ? VERDICT.sin_cambio.color : VERDICT.avance.color });
  const what = o.kind === "restriccion" ? constraint(o.constraint_id)?.description : o.kind === "partida" ? item(o.item_id).name : o.kind === "fuera_de_programa" ? "Fuera de programa" : front(o.front_id).name;
  feed.insertAdjacentHTML("afterbegin", `<div class="obs" style="${live ? "" : "animation:none"}">${shot}<div class="obs-body">
    <div class="obs-top"><span class="chip front">${esc(front(o.front_id).name)}</span><span class="chip state ${o.state}">${STATE_LABEL[o.state]}</span>
    <span class="conf" title="confianza">${confWord(o.confidence)}<i style="--c:${Math.round(o.confidence * 100)}%"></i></span></div>
    <div class="obs-text"><b>${esc(what)}</b> · ${esc(observationText(o.observed))}</div></div></div>`);
  while (feed.children.length > 8) feed.lastElementChild.remove();
}
function hitFront(id, live) {
  S.frontHits.add(id);
  const g = $(`#plano-leer [data-plan-front="${id}"]`);
  if (live && g) {
    const ping = g.querySelector("rect").cloneNode();
    ping.setAttribute("class", "ping");
    g.appendChild(ping);
    setTimeout(() => ping.remove(), 1300);
  }
}
function updateReadCounts() {
  $("#read-count").textContent = S.frames.length ? `${S.readIdx} de ${S.frames.length} leídos` : "";
  $("#obs-count").textContent = S.obs.length ? `${S.obs.length} observaciones` : "";
}
function onListo(live) {
  clearInterval(scanTimer);
  $$(".m-tile.reading").forEach((t) => t.classList.replace("reading", "read"));
  $$(".m-tile").forEach((t) => t.classList.add("read"));
  S.readIdx = S.frames.length;
  S.frontHits = new Set(S.front_states.filter((s) => s.state !== "no_visto").map((s) => s.front_id));
  const best = S.front_states.filter((s) => s.box && s.frame && !BEDROOM_FRONTS.has(s.front_id)).sort((a, b) => b.confidence - a.confidence)[0];
  $("#scanner").className = "scanner ready";
  $("#scan-state").textContent = `Lectura lista · ${S.front_states.length} estados`;
  $("#scan-batch").textContent = "";
  if (best) scanShow(best.frame_t, best);
  updateReadCounts();
  updatePlanReadings();
}

/* ---------- Beat 3: Comparar ---------- */
const WIPE_W = 393, WIPE_H = 699;
function renderCompare() {
  const cs = S.changes;
  const tally = {};
  cs.forEach((c) => (tally[c.verdict] = (tally[c.verdict] || 0) + 1));
  $("#cmp-tally").innerHTML = Object.entries(tally).map(([v, n]) => `<span><i style="background:${VERDICT[v].dot}"></i><b>${n}</b>${VERDICT[v].label.toLowerCase()}</span>`).join("");
  $("#cmp-sub").textContent = `${dayLabel(S.prev.date, true)} contra hoy, ${dayLabel(S.obra.today, true)}, frente por frente`;
  const order = [...cs.filter(isHero), ...cs.filter((c) => canInspect(c) && !isHero(c)), ...cs.filter((c) => !canInspect(c))];
  $("#cmp-list").innerHTML = order.map((c, i) => {
    const v = VERDICT[c.verdict];
    const th = isHero(c)
      ? `${shotHtml(c.before, 30, 52, { noMarks: true, frontId: c.front_id })}${shotHtml(c.after, 30, 52, { noMarks: true, frontId: c.front_id })}`
      : `<span class="ico-box">${icon(BEDROOM_FRONTS.has(c.front_id) ? "bed" : "eyeoff", 22)}</span>`;
    const why = BEDROOM_FRONTS.has(c.front_id) ? "estado del frente" : c.verdict === "no_visto" ? "el recorrido no pasa" : `${STATE_LABEL[c.from]?.toLowerCase()} → ${STATE_LABEL[c.to]?.toLowerCase()}`;
    return `<button class="ch ${canInspect(c) ? "" : "flat"}" data-ch="${c.id}" style="animation-delay:${i * 60}ms" ${canInspect(c) ? "" : "tabindex=-1"}>
      <span class="ch-th">${th}</span><span class="ch-body"><b>${esc(changeTitle(c))}</b><span><i style="background:${v.dot}"></i>${v.label} · ${esc(front(c.front_id).name)} · ${why}</span></span></button>`;
  }).join("");
}
function selectChange(id, animate = true) {
  const c = change(id);
  if (!c || !canInspect(c)) return;
  S.cmpSel = id;
  $$(".ch").forEach((b) => b.classList.toggle("on", b.dataset.ch === id));
  const v = VERDICT[c.verdict];
  const before = changeLabel(c, "before"), after = changeLabel(c, "after");
  const wipe = $("#wipe");
  const hasFrames = Boolean(c.before?.frame || c.after?.frame);
  wipe.classList.toggle("no-frames", !hasFrames);
  wipe.style.setProperty("--mc", v.color);
  $("#wipe-before").innerHTML = hasFrames ? shotHtml(c.before, WIPE_W, WIPE_H, { color: "#cfcac1", label: before.label, anim: animate, frontId: c.front_id }) : "";
  $("#wipe-after").innerHTML = hasFrames ? shotHtml(c.after, WIPE_W, WIPE_H, { color: v.color, label: after.label, sub: after.sub, anim: animate, frontId: c.front_id, align: "right" }) : '<div class="wipe-empty">Sin cuadros públicos para comparar</div>';
  $("#wipe-tag-l").textContent = `${dayLabel(S.prev.date)} · antes`;
  $("#wipe-tag-r").textContent = `Hoy ${dayLabel(S.obra.today)}`;
  if (animate) {
    wipe.classList.remove("glide");
    wipe.style.setProperty("--split", "100%");
    requestAnimationFrame(() => requestAnimationFrame(() => { wipe.classList.add("glide"); wipe.style.setProperty("--split", "42%"); }));
  } else wipe.style.setProperty("--split", "42%");
  const pct = Math.round(c.confidence * 100);
  $("#cmp-detail").innerHTML = `
    <span class="verdict ${c.verdict}">${c.verdict === "fuera_de_programa" ? icon("star", 18) : ""}${v.label}</span>
    <h2 class="cd-title">${esc(changeTitle(c))}</h2>
    <div class="cd-sub">${{ partida: "Partida", restriccion: "Restricción", fuera_de_programa: "Sin partida en el programa", frente: "Frente" }[c.kind]} · ${esc(front(c.front_id).name)}${c.item_id && c.kind === "restriccion" ? ` · para ${esc(item(c.item_id).name.toLowerCase())}` : ""}</div>
    <div class="transition" style="--mc:${v.color}"><span class="st">${STATE_LABEL[c.from]}</span><span class="arrow">${icon("arrowRight", 26)}</span><span class="st to">${STATE_LABEL[c.to]}</span></div>
    <div class="seen-pair"><div><small>${dayLabel(S.prev.date)} · antes</small><p>${esc(observationText(c.observed_before))}</p></div><div class="now"><small>Hoy · ${dayLabel(S.obra.today)}</small><p>${esc(observationText(c.observed_after))}</p></div></div>
    <div class="confbar" style="--mc:${v.color}">Confianza ${confWord(c.confidence)}<i style="--c:${pct}%"></i><b>${pct} %</b></div>
    ${impactHtml(c)}
    ${hasFrames ? '<div class="cd-note">Las tomas de los dos días no son idénticas: se compara el estado del frente, no la foto. Arrastra la cortina.</div>' : ""}`;
}
// What the change means for the program: the stamp it backs in beat 4.
function impactHtml(c) {
  const pu = S.plan_update;
  if (!pu) return "";
  const pi = pu.items.find((i) => i.evidence_change_ids.includes(c.id));
  if (pi) {
    const m = MARK[pi.mark];
    const due = { debia_terminar: "debía terminar hoy", en_ventana: "está en su ventana", futura: `estaba programada para el ${dayLabel(item(pi.id).start)}` }[pi.window];
    return `<div class="impact">${m ? `<span class="im ${pi.mark}" style="--sc:${m.color}">${m.glyph}</span>` : ""}<div><small>En el programa</small><p>${esc(item(pi.id).name)} ${due}: <b>${m?.word ?? "(sin sello)"}</b></p></div></div>`;
  }
  const lib = pu.constraints.find((x) => x.evidence_change_id === c.id);
  if (lib) return `<div class="impact"><span class="im" style="--sc:var(--green)">${icon("check", 22)}</span><div><small>En el programa</small><p>Libera una restricción de <b>${esc(item(constraint(lib.id).item_id).name.toLowerCase())}</b></p></div></div>`;
  const un = pu.unplanned.find((u) => u.change_id === c.id);
  if (un) return `<div class="impact"><span class="im" style="--sc:var(--hazard)">★</span><div><small>Fuera de programa</small><p>${esc(un.question)}</p></div></div>`;
  return "";
}
function initWipe() {
  const wipe = $("#wipe");
  let drag = false;
  const set = (e) => { const r = wipe.getBoundingClientRect(); wipe.style.setProperty("--split", `${clamp(((e.clientX - r.left) / r.width) * 100, 0, 100)}%`); };
  wipe.addEventListener("pointerdown", (e) => { if (wipe.classList.contains("no-frames")) return; drag = true; wipe.classList.remove("glide"); wipe.setPointerCapture(e.pointerId); set(e); });
  wipe.addEventListener("pointermove", (e) => drag && set(e));
  wipe.addEventListener("pointerup", () => (drag = false));
}

/* ---------- Beat 4: Programa (Gantt) ---------- */
const G_START = "2026-12-18", G_END = "2026-12-30";
const LW = 400;
function ganttRows() {
  const n = diffDays(G_START, G_END) + 1;
  const items = S.obra.items
    .filter((it) => it.end >= G_START && it.start <= G_END)
    .sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
  return { n, items };
}
function renderGantt(animate) {
  const el = $("#gantt");
  const { n, items } = ganttRows();
  const W = el.clientWidth, H = el.clientHeight;
  const labelWidth = Math.min(LW, Math.floor(W / 2));
  const dw = (W - labelWidth) / n;
  const rows = items.length + (S.plan_update?.unplanned.length || 0);
  const rh = Math.min(48, Math.floor((H - 54) / Math.max(rows, 1)));
  const today = S.obra.today, tomorrow = S.obra.tomorrow;
  const ti = diffDays(G_START, today);
  const xOf = (iso) => labelWidth + diffDays(G_START, iso) * dw;
  const todayX = labelWidth + (ti + 0.5) * dw;
  el.style.setProperty("--lw", `${labelWidth}px`);

  let h = `<div class="g-head"><div class="g-corner"><b>Partida</b><span><i class="lg-seen"></i>visto</span><span><i class="lg-rep"></i>informado</span></div>`;
  for (let i = 0; i < n; i++) {
    const iso = addDays(G_START, i), d = parseDay(iso), we = [0, 6].includes(d.getUTCDay());
    const walk = iso === S.prev.date || iso === today;
    h += `<div class="g-day ${we ? "we" : ""} ${iso === today ? "today" : ""} ${iso === tomorrow ? "tomorrow" : ""}"><span>${iso === today ? "hoy" : DAYS[d.getUTCDay()]}${walk ? `<i class="cam" title="Recorrido">${icon("video", 13)}</i>` : ""}</span><b>${d.getUTCDate()}</b></div>`;
  }
  h += `</div><div class="g-body">`;
  for (let i = 0; i < n; i++) {
    const iso = addDays(G_START, i), we = [0, 6].includes(parseDay(iso).getUTCDay());
    h += `<div class="g-col ${we ? "we" : ""} ${iso === today ? "today" : ""}" style="left:${labelWidth + i * dw}px;width:${dw}px"></div>`;
  }
  h += `<div class="g-today" style="left:${todayX}px"></div>`;

  const stamps = [];
  items.forEach((it, r) => {
    const pi = planItem(it.id);
    const top = r * rh;
    const dev = pi && ["no_cumplido", "sin_evidencia"].includes(pi.mark);
    const fullX0 = xOf(it.start), fullX1 = xOf(addDays(it.end, 1));
    const x0 = Math.max(fullX0, labelWidth), x1 = Math.min(fullX1, W);
    const libs = (S.plan_update?.constraints || []).filter((c) => constraint(c.id)?.item_id === it.id);
    const unstamped = pi && !MARK[pi.mark] ? '<i class="g-unstamped">(sin sello)</i>' : "";
    h += `<div class="g-row ${dev ? "dev" : ""}" style="top:${top}px;height:${rh}px"><div class="g-lab"><b title="${esc(it.name)}">${esc(it.name)}</b><span>${esc(front(it.front_id).name)} · ${esc(actor(it.responsible_id).name)}</span>${unstamped}</div></div>`;
    h += `<div class="g-bar ${fullX0 < labelWidth ? "clipped" : ""}" style="left:${x0}px;width:${x1 - x0 - 4}px;top:${top + rh / 2 - 11}px">`;
    if (pi && pi.seen_progress !== null) {
      const sx = fullX0 + (pi.seen_progress / 100) * (fullX1 - fullX0) - x0;
      h += `<div class="g-seen" data-w="${Math.max(0, Math.min(sx, x1 - x0 - 4))}" style="--sc:${SEEN_FILL[pi.mark] || "var(--blue)"};width:${animate ? 0 : Math.max(0, Math.min(sx, x1 - x0 - 4))}px"></div>`;
    } else if (pi) {
      h += `<div class="g-seen dashed" style="width:100%"></div>`;
    }
    const rep = pi?.reported_progress ?? it.reported_progress;
    if (pi && rep !== null && rep !== undefined) {
      const rx = clamp(fullX0 + (rep / 100) * (fullX1 - fullX0) - x0 - 4, 1, x1 - x0 - 6);
      h += `<span class="g-rep" style="left:${rx}px" title="Informado ${rep} %"></span>`;
    }
    h += `</div>`;
    let after = x1 + 6;
    if (pi) {
      const m = MARK[pi.mark];
      if (m) {
        const sx = ti >= diffDays(G_START, it.start) && ti <= diffDays(G_START, it.end) ? todayX : clamp(todayX, x0 + 20, x1 - 20);
        stamps.push({ x: sx, y: top + rh / 2, mark: pi.mark, ref: `item:${it.id}` });
        after = Math.max(sx + 26, x1 + 8);
      }
      let tail = m ? `<span class="sw-word" style="color:${m.color}">${m.word}</span>` : "";
      if (pi.discrepancy === "sobre_informado") tail += `<span class="disc over">informado ${pi.reported_progress} % · visto ${STATE_LABEL[pi.seen_state].toLowerCase()}</span>`;
      else if (pi.discrepancy === "sub_informado") tail += `<span class="disc under">${icon("arrowDown", 13).replace("ico-svg", "ico-svg up")}se ve más de lo informado (${pi.reported_progress} %)</span>`;
      else if (pi.seen_state === "no_visto" && rep) tail += `<span class="disc none">informado ${rep} % · sin cuadro que lo respalde</span>`;
      if (tail) h += `<div class="stamp-tail ${animate ? "fall" : ""}" style="left:${after}px;top:${top + rh / 2}px">${tail}</div>`;
    }
    if (libs.length) {
      const lx = pi ? after + 260 : x1 + 10;
      h += `<div class="g-lib" style="left:${Math.min(lx, x1 + 10)}px;top:${top + rh / 2}px">${icon("check", 14)}${libs.map((c) => esc(constraint(c.id).description)).join(" · ")} <em>liberada hoy</em></div>`;
    }
  });
  (S.plan_update?.unplanned || []).forEach((u, k) => {
    const top = (items.length + k) * rh;
    h += `<div class="g-row star" style="top:${top}px;height:${rh}px"><div class="g-lab"><b>★ Piso nuevo en el ${esc(front(u.front_id).name.replace("Hall", "hall"))}</b><span>Fuera de programa · ¿quién lo hizo? ¿es adicional?</span></div></div>`;
    stamps.push({ x: todayX, y: top + rh / 2, mark: "fuera_de_programa", ref: `change:${u.change_id}` });
    h += `<div class="stamp-tail ${animate ? "fall" : ""}" style="left:${todayX + 26}px;top:${top + rh / 2}px"><span class="sw-word" style="color:var(--hazard)">fuera de programa</span><span class="disc star">${esc(u.observed)}</span></div>`;
  });
  stamps.forEach((s, i) => {
    const m = MARK[s.mark];
    h += `<button class="stamp ${s.mark} ${animate ? "fall" : ""}" data-ref="${s.ref}" style="left:${s.x}px;top:${s.y}px;--sc:${m.color};animation-delay:${animate ? 300 + i * 140 : 0}ms" aria-label="${m.word}">${m.glyph}</button>`;
  });
  h += `</div>`;
  el.innerHTML = h;
  if (animate) {
    $$(".stamp-tail.fall", el).forEach((t, i) => (t.style.animationDelay = `${500 + i * 140}ms`));
    requestAnimationFrame(() => requestAnimationFrame(() => $$(".g-seen[data-w]", el).forEach((s, i) => { s.style.transitionDelay = `${200 + i * 140}ms`; s.style.width = `${s.dataset.w}px`; })));
  }
  renderKpis();
  renderPlanStatus();
}
function renderKpis() {
  const pu = S.plan_update;
  if (!pu) { $("#kpis").innerHTML = ""; return; }
  const count = (m) => pu.items.filter((i) => i.mark === m).length;
  const disc = pu.items.filter((i) => i.discrepancy).length;
  const k = [
    ["cumplido", count("cumplido")], ["no_cumplido", count("no_cumplido")], ["sin_evidencia", count("sin_evidencia")],
    ["adelantado", count("adelantado")], ["fuera_de_programa", pu.unplanned.length],
  ];
  $("#kpis").innerHTML = k.map(([m, n]) => `<div class="kpi"><span class="kpi-st" style="--sc:${MARK[m].color}" data-m="${m}">${MARK[m].glyph}</span><b>${n}</b><span>${MARK[m].word}</span></div>`).join("")
    + `<div class="kpi warn"><b>${disc}</b><span>partidas donde lo informado no calza con lo visto</span></div>`;
}
function renderPlanStatus() {
  const el = $("#plan-status");
  if (!S.plan_update) { el.hidden = true; return; }
  el.hidden = false;
  el.className = `plan-status ${S.aceptado ? "ok" : ""}`;
  el.innerHTML = S.aceptado
    ? `${icon("check", 16)}Aplicado · aceptado por ${esc(actor(S.aceptado.accepted_by).name)} a las ${clockOf(S.aceptado.accepted_at)}`
    : `${icon("clock", 16)}Propuesta: nada se guarda hasta que la OT acepte`;
}
function showStampPop(btn) {
  const [kind, id] = btn.dataset.ref.split(":");
  const pop = $("#stamp-pop");
  let c, title, text, extra = "";
  if (kind === "item") {
    const pi = planItem(id), it = item(id);
    c = change(pi.evidence_change_ids[0]);
    title = it.name;
    text = c?.observed_after || "";
    const rep = pi.reported_progress;
    extra = `Informado ${rep ?? "—"} % · visto ${pi.seen_progress === null ? "sin cuadro" : pi.seen_progress + " %"} (${STATE_LABEL[pi.seen_state].toLowerCase()})`;
  } else {
    c = change(id);
    title = `Piso nuevo en el ${front(c.front_id).name.replace("Hall", "hall")}`;
    text = S.plan_update.unplanned.find((u) => u.change_id === id)?.question || c.observed_after;
  }
  const m = MARK[btn.classList[1]];
  pop.innerHTML = `${shotHtml(c?.after, 180, 320, { color: c ? VERDICT[c.verdict].color : "#fff", anim: true, frontId: c?.front_id })}
    <div class="pop-body"><span class="verdict ${c?.verdict || "no_visto"}" style="height:32px;font-size:15px">${m.glyph} ${m.word}</span><h3>${esc(title)}</h3><p>${esc(text)}</p>
    ${extra ? `<p style="color:var(--ink)">${esc(extra)}</p>` : ""}
    <small>${c?.after ? `Cuadro ${mmss(c.after.frame_t)} del recorrido de hoy · confianza ${confWord(c.confidence)}` : "Sin cuadro: se pide una foto"}</small></div>`;
  const r = btn.getBoundingClientRect();
  pop.hidden = false;
  const ph = pop.offsetHeight;
  pop.style.left = `${clamp(r.right + 14, 10, innerWidth - 490)}px`;
  pop.style.top = `${clamp(r.top + r.height / 2 - ph / 2, 80, innerHeight - ph - 10)}px`;
}

/* ---------- Beat 5: Mañana (cards one by one, D-001) ---------- */
// Internal ids such as (P03) or (R07) are dropped from texts a person reads.
const cleanText = (t) => String(t || "").replace(/\s*\((?:[PRKMCA]\d{2}(?:,\s*)?)+\)/g, "").trim();
const deckCards = () => (S.manana || []).filter((m) => m.status !== "depende");
const blockedBy = (m) => (S.manana || []).filter((x) => x.blocked_by === m.id);
function headline(m) {
  if (!m.reasons.length) return item(m.item_id).name;
  return cleanText(m.reasons[0].text.split(":")[0]);
}
// One evidence item per card: the frame that best backs the risk, never a bedroom frame.
function cardEvidence(m) {
  const ids = [];
  for (const r of m.reasons) for (const ref of r.refs) { const p = planItem(ref); if (p && r.type !== "acceso_bloqueado") ids.push(...p.evidence_change_ids); }
  const pi = planItem(m.item_id);
  if (pi) ids.push(...pi.evidence_change_ids);
  for (const r of m.ready) if (r.change_id) ids.push(r.change_id);
  const cs = [...new Set(ids)].map(change).filter(Boolean);
  return cs.find((c) => c.after?.frame && !BEDROOM_FRONTS.has(c.front_id)) || cs[0] || null;
}
function affectsLine(m) {
  const deps = blockedBy(m);
  if (!deps.length) return "";
  const parts = deps
    .map((d) => ({ it: item(d.item_id), k: S.obra.commitments.find((c) => c.id === d.commitment_id) }))
    .sort((a, b) => (a.k?.start_time || "").localeCompare(b.k?.start_time || ""))
    .map(({ it, k }) => `${it.name.split(" ")[0].toLowerCase()}${k ? " " + k.start_time : ""}`);
  return parts.join(" · ");
}
function renderCounters() {
  const all = S.manana || [];
  const n = (s) => all.filter((m) => m.status === s).length;
  const blocker = all.find((m) => blockedBy(m).some((d) => d.status === "depende"));
  const via = blocker ? front(item(blocker.item_id).front_id).name.toLowerCase() : "";
  $("#counters").innerHTML = all.length ? [
    ["red", n("en_riesgo"), "en riesgo"], ["amber", n("confirmar"), "por confirmar"],
    ["dep", n("depende"), `${n("depende") === 1 ? "depende" : "dependen"} de la ${via}`], ["green", n("listo"), "sin problema"],
  ].filter(([, v]) => v).map(([c, v, t]) => `<span class="cnt ${c}"><b>${v}</b>${t}</span>`).join("") : "";
}
function renderTabs() {
  const cards = deckCards();
  $("#tabs").innerHTML = cards.map((m, i) => {
    const sent = S.seguimiento.filter((s) => s.manana_id === m.id);
    const done = sent.length && sent.length >= m.follow.length;
    const sub = done ? (sent.every((s) => s.reply) ? "respondió" : "WhatsApp enviado") : STATUS[m.status].label.toLowerCase();
    return `<button class="tab ${i === S.cardIdx ? "on" : ""} ${done ? "done" : ""}" data-card="${i}" style="--kc:${STATUS[m.status].kc}">
      <span class="tn">${done ? icon("check", 15) : i + 1}</span><span class="tt"><b>${esc(item(m.item_id).name)}</b><small>${sub}</small></span></button>`;
  }).join("");
}
function renderDeck(animate = true) {
  const deck = $("#deck");
  const cards = deckCards();
  renderCounters();
  renderTabs();
  if (!cards.length) { deck.innerHTML = `<div class="deck-empty">Los compromisos de mañana aparecen cuando termina la comparación</div>`; return; }
  S.cardIdx = clamp(S.cardIdx, 0, cards.length - 1);
  const m = cards[S.cardIdx];
  const st = STATUS[m.status];
  const it = item(m.item_id), resp = actor(it.responsible_id);
  const k = S.obra.commitments.find((c) => c.id === m.commitment_id);
  const meta = [`<b>${esc(it.name)}</b>`, k?.start_time, resp.name, k ? `${k.crew_size} ${k.crew_size === 1 ? "persona" : "personas"}` : null].filter(Boolean).join(" · ");
  const ev = cardEvidence(m);
  const evHtml = ev?.after?.frame && !BEDROOM_FRONTS.has(ev.front_id)
    ? `${shotHtml(ev.after, 252, 448, { color: VERDICT[ev.verdict].color, anim: animate, frontId: ev.front_id, label: changeLabel(ev).label, sub: `hoy · confianza ${confWord(ev.confidence)}` })}`
    : `<div class="fact">${icon("eyeoff", 40)}<b>${esc(ev?.observed_after || "Sin cuadro del recorrido")}</b><span>Sin evidencia en el video: se pide una foto</span></div>`;
  const affects = affectsLine(m);
  const sent = S.seguimiento.filter((s) => s.manana_id === m.id);
  const f0 = m.follow[0];
  const allSent = m.follow.length && sent.length >= m.follow.length;
  const action = !m.follow.length ? "" : allSent
    ? `<div class="sent-note">${icon("check", 22)}<span>Enviado a ${m.follow.map((f) => esc(actor(f.to_id).name)).join(" y ")} · ${sent.every((s) => s.reply) ? "respondió" : "esperando respuesta"}</span></div>`
    : `<button class="btn follow-btn" data-wa="${m.id}">${icon("whatsapp", 26)}<span>Seguir<small>WhatsApp ya escrito para ${esc(actor(f0.to_id).name.split(" ")[0])}${m.follow.length > 1 ? ` y ${m.follow.length - 1} más` : ""}</small></span></button>`;
  const firstHasRest = m.reasons[0]?.text.includes(":");
  const reasons = m.reasons.filter((r, i) => i > 0 || firstHasRest).map((r, i) => {
    const text = cleanText(i === 0 && firstHasRest ? r.text.split(":").slice(1).join(":") : r.text);
    return `<div class="row-r"><span class="ri">${icon(REASON[r.type]?.icon || "doc", 20)}</span><div><b>${REASON[r.type]?.label || r.type}</b><p>${esc(text.charAt(0).toUpperCase() + text.slice(1))}</p></div></div>`;
  });
  const pi = planItem(m.item_id);
  if (pi?.discrepancy) reasons.push(`<div class="row-r"><span class="ri">${icon("doc", 20)}</span><div><b>Informado contra visto</b><p>Informado ${pi.reported_progress} % · visto ${STATE_LABEL[pi.seen_state].toLowerCase()}</p></div></div>`);
  const ready = m.ready.map((r) => `<div class="row-r ok"><span class="ri">${icon("check", 20)}</span><div><b>${esc(r.text)}</b><p>Visto en el recorrido de hoy</p></div></div>`);
  const others = m.follow.slice(1).map((f) => `<div class="row-r wa"><span class="ri">${icon("whatsapp", 20)}</span><div><b>También a ${esc(actor(f.to_id).name)}</b><p>${esc(f.text)}</p></div></div>`);
  const more = [...reasons, ...ready, ...others];
  const cardHtml = `<article class="card ${m.status} ${animate ? "enter" : ""}" style="--kc:${st.kc};--kc-ink:${st.ink}">
    <div class="card-ev">${evHtml}</div>
    <div class="card-main">
      <div class="card-top"><span class="status"><i></i>${m.status === "en_riesgo" ? "Compromiso en riesgo" : m.status === "confirmar" ? "Por confirmar" : st.label}</span><span class="of">${S.cardIdx + 1} de ${cards.length}</span></div>
      <div class="card-meta">${meta}</div>
      <h2 class="card-title">${esc(headline(m))}</h2>
      ${affects ? `<div class="affects">${icon("stairs", 24)}<span>Afecta a: <b>${esc(affects)}</b></span></div>` : ""}
      <div class="more" hidden>${more.join("")}</div>
      <div class="card-actions">${action}${more.length ? `<button class="more-btn" data-more>ver más</button>` : ""}</div>
    </div>
  </article>`;
  const ghosts = cards.length - S.cardIdx - 1;
  deck.innerHTML = (ghosts > 1 ? `<div class="card ghost g2"></div>` : "") + (ghosts > 0 ? `<div class="card ghost g1"></div>` : "") + cardHtml;
  fitTitle($(".card-title", deck));
  $("#deck-prev").disabled = S.cardIdx === 0;
  $("#deck-next").disabled = S.cardIdx >= cards.length - 1;
}
function fitTitle(el) {
  if (!el) return;
  for (let size = 38; size >= 28; size -= 2) {
    el.style.setProperty("--card-title-size", `${size}px`);
    if (el.scrollHeight <= size * 1.2 + 2) return;
  }
}
function toggleMore(btn) {
  const card = btn.closest(".card");
  const more = $(".more", card);
  more.hidden = !more.hidden;
  card.classList.toggle("open", !more.hidden);
  btn.textContent = more.hidden ? "ver más" : "ver menos";
}
async function moveCard(dir) {
  const n = deckCards().length;
  const to = S.cardIdx + dir;
  if (to < 0 || to >= n) return;
  const card = $(".card:not(.ghost)");
  card?.classList.add(dir > 0 ? "fly-left" : "fly-right");
  await sleep(320);
  S.cardIdx = to;
  renderDeck();
}
async function followCard(id) {
  const m = S.manana.find((x) => x.id === id) || deckCards()[S.cardIdx];
  if (!m?.follow.length) return;
  $(".card:not(.ghost)")?.classList.add("fly-up");
  await sleep(300);
  openPhone(m.id, Math.max(0, m.follow.findIndex((f) => !msgFor(m.id, f.to_id))));
  goto(6);
  renderDeck(false);
}

/* ---------- Beat 6: Seguir ---------- */
function openPhone(mananaId, idx) {
  S.phone = { mananaId, idx };
  renderPhone();
}
const msgFor = (mananaId, toId) => S.seguimiento.find((s) => s.manana_id === mananaId && s.to_id === toId);
function renderPhone(anim = true) {
  const el = $("#phone");
  if (!S.phone) {
    el.innerHTML = `<div class="ph-band">Demo · mensajes simulados</div><div class="ph-empty">Elige un riesgo y toca «Seguir»: el agente deja el WhatsApp escrito</div>`;
    $("#phone-side").textContent = "";
    return;
  }
  const m = S.manana.find((x) => x.id === S.phone.mananaId);
  const f = m.follow[S.phone.idx];
  const who = actor(f.to_id);
  const msg = msgFor(m.id, f.to_id);
  const now = clockNow();
  let chat = `<span class="ph-day">Hoy</span><span class="ph-notice">Escrito por el agente desde el recorrido de hoy. Lo envías tú.</span>`;
  if (msg) {
    chat += `<div class="bub out">${esc(msg.text)}<span class="meta">${clockOf(msg.sent_at)} <span class="ticks ${anim ? "" : "read"}" id="ticks">${ticksSvg(!anim)}</span></span></div>`;
    if (msg.reply) chat += `<div class="bub in"><span class="sim-tag">Respuesta simulada para la demo</span>${esc(msg.reply.text)}<span class="meta">${clockOf(msg.reply.at)}</span></div>`;
    else chat += `<span class="ph-wait" id="ph-wait" ${anim ? "hidden" : ""}><i></i>Esperando respuesta</span>`;
  }
  el.innerHTML = `<div class="ph-band">Demo · mensajes simulados</div>
    <div class="ph-head"><span class="ph-ava">${initials(who.name)}</span><div class="ph-title"><b>${esc(who.name)}</b><span>${esc(who.role)}${who.specialty ? ` · ${esc(who.specialty)}` : ""}</span></div>${m.follow.length > 1 ? `<span class="ph-n">${S.phone.idx + 1} de ${m.follow.length}</span>` : ""}</div>
    <div class="ph-chat" id="ph-chat">${chat}</div>
    ${msg ? (msg.reply ? "" : `<button class="ph-reply" id="ph-reply">Simular la respuesta de ${esc(who.name.split(" ")[0])} (demo)</button>`)
      : `<div class="ph-foot"><textarea class="ph-input" id="ph-input" rows="5">${esc(f.text)}</textarea><button class="ph-send" id="ph-send" aria-label="Enviar">${icon("send", 20)}</button></div>`}`;
  const next = m.follow[S.phone.idx + 1];
  $("#phone-side").innerHTML = next && msg ? `<button class="tr-btn" id="ph-next">${icon("whatsapp", 18)}Escribir a ${esc(actor(next.to_id).name)}</button>` : `${esc(item(m.item_id).name)} · ${STATUS[m.status].label.toLowerCase()}`;
  const input = $("#ph-input");
  const chatEl = $("#ph-chat");
  requestAnimationFrame(() => {
    if (!chatEl.isConnected) return;
    el.classList.add("in");
    if (input) input.style.height = `${input.scrollHeight + 2}px`;
    chatEl.scrollTop = chatEl.scrollHeight;
  });
}
async function sendPhone() {
  const m = S.manana.find((x) => x.id === S.phone.mananaId);
  const f = m.follow[S.phone.idx];
  $("#ph-send").disabled = true;
  const r = await fetch("/api/seguir", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ manana_id: m.id, to_id: f.to_id }) });
  const body = await r.json();
  if (!r.ok) return failure(body.mensaje);
  body.mensaje.text = $("#ph-input")?.value || body.mensaje.text;
  S.seguimiento = [...S.seguimiento.filter((s) => s.id !== body.mensaje.id), body.mensaje];
  renderPhone(true);
  const ticks = $("#ticks");
  await sleep(700);
  ticks.innerHTML = ticksSvg(true);
  await sleep(1100);
  ticks.classList.add("read");
  await sleep(400);
  $("#ph-wait")?.removeAttribute("hidden");
  renderTrack();
  renderRail();
  renderDeck(false);
}
async function simulateReply() {
  const m = S.manana.find((x) => x.id === S.phone.mananaId);
  const msg = msgFor(m.id, m.follow[S.phone.idx].to_id);
  $("#ph-reply").disabled = true;
  $("#ph-wait")?.remove();
  $("#ph-chat").insertAdjacentHTML("beforeend", `<span class="typing" id="typing"><i></i><i></i><i></i></span>`);
  $("#ph-chat").scrollTop = 1e6;
  const r = await fetch(`/api/seguir/${msg.id}/respuesta`, { method: "POST" });
  const body = await r.json();
  if (!r.ok) return failure(body.mensaje);
  await sleep(1300);
  Object.assign(msg, body.mensaje);
  renderPhone(false);
  renderTrack();
  renderRail();
  renderDeck(false);
}
function renderTrack() {
  const risks = deckCards().filter((m) => m.follow.length);
  $("#track-count").textContent = risks.length ? `${S.seguimiento.length} de ${risks.reduce((a, m) => a + m.follow.length, 0)} enviados` : "";
  $("#track-list").innerHTML = risks.length ? risks.map((m) => {
    const it = item(m.item_id);
    const active = S.phone?.mananaId === m.id;
    const rows = m.follow.map((f) => {
      const msg = msgFor(m.id, f.to_id);
      const st = !msg ? `<span class="tr-state none">Sin seguir</span>` : msg.reply ? `<span class="tr-state ok">${icon("check", 14)}Respondió</span>` : `<span class="tr-state wait">Esperando respuesta</span>`;
      return `<div class="tr-top"><span class="tr-who">${esc(actor(f.to_id).name)}</span><span style="flex:1"></span>${st}</div>${msg?.reply ? `<div class="tr-reply">${esc(msg.reply.text)}<small>respuesta simulada para la demo · ${clockOf(msg.reply.at)}</small></div>` : ""}`;
    }).join("");
    const pending = m.follow.some((f) => !msgFor(m.id, f.to_id));
    return `<div class="tr ${active ? "active" : ""}" style="--kc:${STATUS[m.status].kc}"><div class="tr-top"><span class="dotk"></span><b>${esc(it.name)}</b></div>${rows}${pending && !active ? `<button class="tr-btn" data-follow="${m.id}">${icon("whatsapp", 18)}Seguir</button>` : ""}</div>`;
  }).join("") : `<div class="deck-empty">Sin riesgos todavía</div>`;
}
function renderAccept() {
  const el = $("#accept");
  const pu = S.plan_update;
  if (!pu) { el.innerHTML = `<h3>Actualización del programa</h3><div class="hint">Aparece cuando el agente termina de leer el recorrido</div>`; return; }
  const lines = pu.items.map((i) => {
    const m = MARK[i.mark];
    const disc = i.discrepancy === "sobre_informado" ? "informado de más" : i.discrepancy === "sub_informado" ? "informado de menos" : "";
    return `<div class="acc">${m ? `<i class="${i.mark}" style="--sc:${m.color}">${m.glyph}</i>` : `<span aria-hidden="true"></span>`}<span>${esc(item(i.id).name)}</span><em>${m?.word ?? "(sin sello)"}${disc ? ` · ${disc}` : ""}</em></div>`;
  });
  for (const c of pu.constraints) lines.push(`<div class="acc"><i style="--sc:var(--green)">${icon("check", 15)}</i><span>${esc(constraint(c.id).description)}</span><em>liberada</em></div>`);
  for (const u of pu.unplanned) lines.push(`<div class="acc"><i style="--sc:var(--hazard)">★</i><span>Piso nuevo en el ${esc(front(u.front_id).name.replace("Hall", "hall"))}</span><em>fuera de programa</em></div>`);
  el.innerHTML = `<h3>Actualización del programa</h3><div class="hint">Propuesta del agente a partir del recorrido de hoy</div><div class="acc-list">${lines.join("")}</div>
    ${S.aceptado
      ? `<div class="acc-done">${icon("check", 26)}<div>Programa actualizado<small>Aceptado por ${esc(actor(S.aceptado.accepted_by).name)} (OT) a las ${clockOf(S.aceptado.accepted_at)}</small></div></div>`
      : `<button class="btn primary" id="accept-btn">${icon("check", 22)}Aceptar actualización del programa</button><div class="acc-note">Nada se guarda antes de que la OT acepte</div>`}`;
}
async function acceptPlan() {
  $("#accept-btn").disabled = true;
  const r = await fetch("/api/plan/aceptar", { method: "POST" });
  const body = await r.json();
  if (!r.ok) return failure(body.mensaje);
  S.aceptado = body;
  renderAccept();
  renderPlanStatus();
  renderRail();
}

/* ---------- Visibility: each beat animates when it comes into view with data ---------- */
function onEnter(n) {
  S.here = n;
  renderRail();
  const key = (k) => `${S.run?.id}:${k}`;
  if (n === 3 && S.changes && S.entered[3] !== key(3)) { S.entered[3] = key(3); selectChange((S.changes.find(isHero) ?? S.changes.find(canInspect))?.id, true); }
  if (n === 4 && S.plan_update && S.entered[4] !== key(4)) { S.entered[4] = key(4); renderGantt(true); }
  if (n === 5 && S.manana && S.entered[5] !== key(5)) { S.entered[5] = key(5); renderDeck(true); }
  if (n === 6) { renderTrack(); renderAccept(); if (S.phone) renderPhone(false); }
}

/* ---------- Events ---------- */
function resetRun() {
  clearInterval(scanTimer);
  for (const id of ["mode-cache", "mode-comparar", "mode-aplicar", "mode-manana"]) {
    document.getElementById(id).hidden = true;
  }
  Object.assign(S, { run: null, frames: [], total: 0, extracted: false, readIdx: 0, batches: 0, obs: [], frontHits: new Set(), front_states: null, changes: null, plan_update: null, manana: null, seguimiento: [], aceptado: null, cmpSel: null, cardIdx: 0, phone: null, entered: {} });
  plan.showModel = true;
  plan.period = "r2";
  for (const button of $$("[data-plan-period]")) button.setAttribute("aria-pressed", String(button.dataset.planPeriod === plan.period));
  refreshPlanModel();
  $("#film-today").innerHTML = `<div class="film-empty">Los cuadros caen aquí mientras ffmpeg los corta</div>`;
  $("#today-meta").textContent = "esperando el video";
  $("#mosaic").innerHTML = "";
  $("#feed").innerHTML = "";
  $("#scanner").className = "scanner";
  $("#scan-state").textContent = "Esperando cuadros";
  $("#scan-img").removeAttribute("src");
  $("#scan-marks").innerHTML = "";
  $("#scan-t").textContent = $("#scan-batch").textContent = "";
  closePlanMedia();
  updatePlanReadings();
  $("#cmp-list").innerHTML = $("#cmp-detail").innerHTML = $("#cmp-tally").innerHTML = "";
  $("#wipe-before").innerHTML = "";
  $("#wipe-after").innerHTML = `<div class="wipe-empty">Los pares antes y después aparecen cuando termina la lectura</div>`;
  $("#phone").classList.remove("in");
  renderGantt(false); renderDeck(false); renderPhone(); renderTrack(); renderAccept(); updateReadCounts(); renderRail();
  if (!$("#drop").classList.contains("busy")) setDrop("");
}

const HANDLERS = {
  reinicio: () => { const keep = $("#drop").className; resetRun(); $("#drop").className = keep; },
  "recorrido.creado": (d) => {
    S.run = d;
    refreshPlanModel();
    $("#today-meta").textContent = `${dayLabel(d.date, true)} · ${d.file ? esc(d.file) : ""}`;
    if (!S.upload) setDrop("busy cutting", { file: `<b>${d.id === "r2" ? "Recorrido de ejemplo" : esc(d.file)}</b><span>${d.id === "r2" ? "video 2, cuadros ya cortados" : ""}</span>`, bar: 0, msg: "Cortando en cuadros", small: "" });
  },
  "frames.extraido": (d, live) => {
    S.frames.push({ t: d.t, file: d.file });
    S.total = d.total || S.total;
    addTodayFrame(d, S.total, live);
    $("#preview-img").src = frameUrl(S.run.id, d.file);
    $("#preview-t").textContent = mmss(d.t);
    const n = S.frames.length;
    const done = S.total && n >= S.total;
    setDrop(done ? "busy done" : "busy cutting", { bar: S.total ? (100 * n) / S.total : 50, msg: done ? `${icon("check", 22)}${n} cuadros listos` : `Cuadro ${n} de ${S.total || "…"}`, small: done ? `${mmss(d.t + 2)} de video` : mmss(d.t) });
    $("#today-meta").textContent = `${dayLabel(S.obra.today, true)} · ${n} cuadros${S.run.file ? ` · ${S.run.file}` : ""}`;
    if (done) {
      S.extracted = true;
      renderMosaic();
      if (live) startBatchScan();
    }
    renderRail();
  },
  "lectura.lote": (d, live) => {
    $("#mode-cache").hidden = d.desde_cache !== true;
    if (!S.extracted) { S.extracted = true; renderMosaic(); }
    if (AUTO_ADVANCE && live && S.batches === 0 && S.here < 2) goto(2);
    onLote(d, live);
  },
  "lectura.listo": (d, live) => {
    S.front_states = d.front_states;
    onListo(live);
    renderRail();
  },
  "comparacion.listo": (d, live) => {
    S.changes = d.changes;
    $("#mode-comparar").hidden = d.simulado !== true;
    renderCompare();
    if (live && AUTO_ADVANCE) setTimeout(() => goto(3), 2200);
    else if (S.here === 3) onEnter(3);
    renderRail();
  },
  "plan.propuesto": (d) => {
    S.plan_update = d.plan_update;
    $("#mode-aplicar").hidden = d.simulado !== true;
    if (S.here === 4) onEnter(4); else renderGantt(false);
    renderAccept();
    renderRail();
  },
  "manana.listo": (d) => {
    S.manana = d.manana;
    $("#mode-manana").hidden = d.simulado !== true;
    if (S.here === 5) onEnter(5); else renderDeck(false);
    renderTrack();
    renderRail();
  },
  error: (d) => { failure(d.mensaje); setDrop(""); },
};

function connect() {
  const es = new EventSource("/api/eventos");
  for (const [name, fn] of Object.entries(HANDLERS)) es.addEventListener(name, (e) => fn(JSON.parse(e.data), S.synced));
  es.addEventListener("sync", () => {
    S.synced = true;
    if (S.run && !S.front_states && S.extracted) startBatchScan();
    onEnter(S.here);
  });
}

/* ---------- Init ---------- */
async function init() {
  $$("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon, Number(el.dataset.size) || 18)));
  const st = await (await fetch("/api/estado")).json();
  S.obra = st.obra;
  S.prev = st.recorridos.find((r) => r.id === "r1");
  S.modulos = st.modulos;
  S.seguimiento = st.seguimiento || [];
  S.aceptado = st.aceptado;
  byId = {
    fronts: Object.fromEntries(st.obra.fronts.map((x) => [x.id, x])),
    items: Object.fromEntries(st.obra.items.map((x) => [x.id, x])),
    actors: Object.fromEntries(st.obra.actors.map((x) => [x.id, x])),
    constraints: Object.fromEntries(st.obra.constraints.map((x) => [x.id, x])),
  };
  $("#obra-name").textContent = `${st.obra.name} · ${st.obra.subtitle}`;
  $("#today-label").textContent = dayLabel(st.obra.today, true);
  $("#tomorrow-label").textContent = dayLabel(st.obra.tomorrow, true);
  $("#mode-leer").hidden = st.modulos["leer.mjs"] !== "fixtures";
  renderPrevFilm();
  initPlan();
  resetRun();
  S.seguimiento = st.seguimiento || [];
  S.aceptado = st.aceptado;
  initWipe();

  const drop = $("#drop");
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); uploadFile(e.dataTransfer.files[0]); });
  $("#file").addEventListener("change", (e) => uploadFile(e.target.files[0]));
  $("#ejemplo").addEventListener("click", useExample);

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-goto],[data-ch],[data-card],[data-follow],[data-wa],[data-more],#deck-prev,#deck-next,#ph-send,#ph-reply,#ph-next,#accept-btn");
    if (!t) return;
    if (t.dataset.goto) goto(Number(t.dataset.goto));
    else if (t.dataset.ch) selectChange(t.dataset.ch, true);
    else if (t.dataset.card) { S.cardIdx = Number(t.dataset.card); renderDeck(); }
    else if (t.dataset.follow) { openPhone(t.dataset.follow, S.manana.find((m) => m.id === t.dataset.follow).follow.findIndex((f) => !msgFor(t.dataset.follow, f.to_id))); renderTrack(); }
    else if (t.dataset.wa) followCard(t.dataset.wa);
    else if (t.dataset.more !== undefined) toggleMore(t);
    else if (t.id === "deck-prev") moveCard(-1);
    else if (t.id === "deck-next") moveCard(1);
    else if (t.id === "ph-send") sendPhone();
    else if (t.id === "ph-reply") simulateReply();
    else if (t.id === "ph-next") { S.phone.idx++; renderPhone(); renderTrack(); }
    else if (t.id === "accept-btn") acceptPlan();
  });
  $("#gantt").addEventListener("pointerover", (e) => { const s = e.target.closest(".stamp"); if (s) showStampPop(s); });
  $("#gantt").addEventListener("pointerout", (e) => { if (e.target.closest(".stamp")) $("#stamp-pop").hidden = true; });
  $("#gantt").addEventListener("focusin", (e) => { const s = e.target.closest(".stamp"); if (s) showStampPop(s); });
  $("#gantt").addEventListener("focusout", () => ($("#stamp-pop").hidden = true));
  document.addEventListener("keydown", (e) => {
    if (S.here !== 5 || e.target.matches("textarea")) return;
    if (e.key === "ArrowRight") moveCard(1);
    if (e.key === "ArrowLeft") moveCard(-1);
  });

  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) onEnter(Number(en.target.dataset.beat));
  }, { root: $("#flow"), threshold: 0.6 });
  $$(".beat").forEach((b) => io.observe(b));
  addEventListener("resize", () => S.plan_update && renderGantt(false));
  connect();
}
init();
