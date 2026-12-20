// Recorridos: five tabs for the day. Programa (the Gantt with today's stamps), Fuentes (video, WhatsApp
// and documents, mounted from fuentes.js), Revisiones pendientes (one card per reported change: accept,
// reject or leave por revisar), Mañana (next day) and Resumen (the plano by progress, accept the update). Everything on
// screen comes from /api/estado, /api/fuentes and the SSE stream /api/eventos; the OT's decisions live
// in this page until the OT accepts the update, and then the server keeps them.

/* ---------- Icons (24×24 stroke, same set as the maqueta) ---------- */
const ICON_PATHS = {
  tower: '<path d="M9 22l1.2-9h3.6L15 22"/><path d="M7 13h10"/><path d="M8 13l-1-5h10l-1 5"/><path d="M6 8h12"/><path d="M12 8V5"/><path d="M9.5 3.5a3.5 3.5 0 0 1 5 0"/>',
  video: '<path d="M23 7l-7 5 7 5z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
  arrowDown: '<path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/>',
  arrowRight: '<path d="M5 12h14"/><path d="M12 5l7 7-7 7"/>',
  back: '<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>',
  arrowUp: '<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/>',
  arrows: '<path d="M8 7l-5 5 5 5"/><path d="M16 7l5 5-5 5"/>',
  spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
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
  gantt: '<path d="M3 3v18h18"/><path d="M7 7h7"/><path d="M10 12h8"/><path d="M8 17h5"/>',
  plan: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h8v9"/><path d="M14 3v7h7"/>',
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
const clockOf = (iso) => new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
const mmss = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
const fileForT = (t) => `t${String(t / 2 + 1).padStart(3, "0")}.jpg`;
const frameUrl = (wid, file) => `/api/recorridos/${wid}/frames/${file}`;
const confWord = (c) => (c >= 0.8 ? "alta" : c >= 0.6 ? "media" : "baja");
const initials = (name) => name.split(" ").map((w) => w[0]).slice(0, 2).join("");
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const addDays = (iso, n) => new Date(parseDay(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
const diffDays = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);
// The example videos carry the time WhatsApp delivered them in their name: video-2-recibido-2026-12-19-1135.mp4.

const STATE_LABEL = { sin_empezar: "Sin empezar", en_curso: "En curso", terminado: "Terminado", bloqueado: "Bloqueado", no_visto: "No visto", cumplida: "Cumplida", pendiente: "Pendiente" };
const VERDICT = {
  avance: { label: "Avance", color: "#7fc794", dot: "var(--green)" },
  sin_cambio: { label: "Sin cambio", color: "#e4ac55", dot: "var(--amber)" },
  fuera_de_programa: { label: "Fuera de programa", color: "#de9f27", dot: "var(--hazard)" },
  retroceso: { label: "Retroceso", color: "#e58b7c", dot: "var(--red)" },
  no_visto: { label: "No visto", color: "#b0a893", dot: "var(--ink-4)" },
};
const MARK = {
  cumplido: { glyph: "✓", word: "cumplido", color: "var(--green)", ink: "var(--green-ink)" },
  no_cumplido: { glyph: "✗", word: "no cumplido", color: "var(--red)", ink: "var(--red-ink)" },
  sin_evidencia: { glyph: "?", word: "sin evidencia", color: "var(--ink)" },
  adelantado: { glyph: icon("arrowUp", 20), word: "adelantado", color: "var(--blue)" },
  en_plazo: { glyph: "●", word: "en plazo", color: "var(--green)", ink: "var(--green-ink)" },
  fuera_de_programa: { glyph: "★", word: "fuera de programa", color: "var(--hazard)", ink: "var(--amber-ink)" },
};
const SEEN_FILL = { cumplido: "var(--green)", no_cumplido: "var(--red)", adelantado: "var(--blue)", en_plazo: "var(--green)" };
const STATUS = {
  en_riesgo: { label: "En riesgo", kc: "var(--red)", ink: "var(--red-ink)" },
  confirmar: { label: "Confirmar", kc: "var(--amber)", ink: "var(--amber-ink)" },
  depende: { label: "Depende", kc: "var(--ink-3)", ink: "var(--ink-2)" },
  listo: { label: "Listo", kc: "var(--green)", ink: "var(--green-ink)" },
};
const ZONE = {
  terminado: { label: "Terminado", color: "#6edf9e" },
  en_curso: { label: "En curso", color: "#8bbcff" },
  sin_empezar: { label: "Sin empezar o sin avance visto", color: "#a2aebd" },
  atrasado: { label: "Atrasado", color: "#ff8378" },
  por_revisar: { label: "Por revisar", color: "#c9a7ff" },
};
const TABS = [
  { id: "programa", label: "Programa", icon: "gantt" },
  { id: "fuentes", label: "Fuentes", icon: "doc" },
  { id: "agentes", label: "Agentes", icon: "spark" },
  { id: "revisiones", label: "Revisiones pendientes", icon: "camera" },
  { id: "manana", label: "Mañana", icon: "clock" },
  { id: "resumen", label: "Resumen", icon: "plan" },
];
// Furnished bedrooms only count as the state of their frente; their frames are never highlighted.
const BEDROOM_FRONTS = new Set(["F06", "F07", "F08"]);

/* ---------- Pure rules of the day's review ---------- */
const REVIEW_VERDICTS = new Set(["avance", "retroceso", "fuera_de_programa"]);
const ON_TRACK = new Set(["cumplido", "en_plazo", "adelantado"]);
const isLate = (pi) => pi.mark === "no_cumplido" || (pi.mark === "sin_evidencia" && pi.window === "debia_terminar");

// The changes the OT accepts or rejects one by one: progress and unplanned work first, then setbacks,
// then "sin cambio" only where the program says the partida should have progressed (no cumplido).
// Within each group, walkthrough order.
const REVIEW_RANK = { fuera_de_programa: 0, avance: 0, retroceso: 1, sin_cambio: 2 };
function reviewChanges(changes, planItems = []) {
  const overdue = new Set(planItems.filter((i) => i.mark === "no_cumplido").flatMap((i) => i.evidence_change_ids || []));
  return (changes || [])
    .filter((c) => !BEDROOM_FRONTS.has(c.front_id))
    .filter((c) => REVIEW_VERDICTS.has(c.verdict) || (c.verdict === "sin_cambio" && overdue.has(c.id)))
    .sort((a, b) => REVIEW_RANK[a.verdict] - REVIEW_RANK[b.verdict] || (a.after?.frame_t ?? Infinity) - (b.after?.frame_t ?? Infinity));
}

// Partidas reported only by the other sources (WhatsApp, fotos) also become cards. If the walkthrough saw
// the partida without a change worth reviewing, that change is the card; otherwise a card made from the
// evidencias, with no frames. Needs the signal rules of recomendar.js.
function reviewCards(changes, planItems, evidencias = [], evidenceSignal) {
  const list = reviewChanges(changes, planItems);
  if (!evidenceSignal) return list;
  const covered = new Set(list.filter((c) => c.kind === "partida").map((c) => c.item_id));
  const extra = [...new Set(evidencias.map((e) => e.item_id))].filter((id) => id && !covered.has(id)).map((id) => {
    const seen = (changes || []).find((c) => c.kind === "partida" && c.item_id === id && c.verdict !== "no_visto" && !BEDROOM_FRONTS.has(c.front_id));
    if (seen) return seen;
    const top = evidencias.filter((e) => e.item_id === id).sort((a, b) => (b.confianza ?? 0) - (a.confianza ?? 0))[0];
    const signal = evidenceSignal(top);
    return {
      id: `fuentes-${id}`, kind: "partida", source: "fuentes", item_id: id, front_id: item(id)?.front_id,
      verdict: { terminado: "avance", avance: "avance", problema: "retroceso", sin_avance: "sin_cambio" }[signal],
      to: { terminado: "terminado", avance: "en_curso" }[signal] ?? null, before: null, after: null,
      ...(signal === "avance" && top.avance_pct != null && { avance_pct: top.avance_pct }),
    };
  });
  return [...list, ...extra];
}

// The plan update with the OT's decisions applied. The logic lives in plan-dia.js (loaded in init), shared
// with the daily report so the printed sheet shows the plan on screen.
function effectivePlan(pu, decisions = {}, reports = [], itemOf = (id) => item(id), today = S.obra?.today) {
  return planDia.effectivePlan(pu, decisions, reports, itemOf, today);
}

function planGroups(planItems) {
  return { late: planItems.filter(isLate), onTrack: planItems.filter((i) => ON_TRACK.has(i.mark)) };
}

// Color of a frente on the summary plano after today's decisions.
function zoneStatus(frontId, { changes = [], planItems = [], decisions = {}, frontOfItem }) {
  if (changes.some((c) => c.front_id === frontId && decisions[c.id] === "por_revisar")) return "por_revisar";
  if (planItems.some((i) => frontOfItem(i.id) === frontId && isLate(i))) return "atrasado";
  const states = changes
    .filter((c) => c.front_id === frontId && c.kind !== "restriccion" && decisions[c.id] !== "rechazado")
    .map((c) => c.to);
  if (states.includes("en_curso")) return "en_curso";
  if (states.includes("terminado")) return states.some((s) => s === "sin_empezar" || s === "bloqueado") ? "en_curso" : "terminado";
  return "sin_empezar";
}

/* ---------- State ---------- */
const S = {
  obra: null, prev: null, modulos: {},
  run: null, frames: [], total: 0, extracted: false, loading: false,
  readIdx: 0, batches: 0, obs: [], frontHits: new Set(),
  front_states: null, changes: null, plan_update: null, manana: null,
  seguimiento: [], aceptado: null, carriedReports: [], accepting: false,
  decisions: {}, reviewIdx: 0, deciding: false, auto: null, ganttView: "principal",
  agentes: [], registro: [], orq: null, orqBusy: false, agLive: false,
  synced: false, tab: "programa", phone: null,
  upload: null, fuentes: { fuentes: [], evidencias: [], planificacion: null },
};
// recomendar.js: recommend, planningComments and the signal rules. Loaded in init().
let R = null;
let byId = {};
const front = (id) => byId.fronts[id];
const item = (id) => byId.items[id];
const actor = (id) => byId.actors[id];
const constraint = (id) => byId.constraints[id];
const change = (id) => S.changes?.find((c) => c.id === id);
function programPlan() {
  if (S.aceptado?.plan_aceptado) return S.aceptado.plan_aceptado;
  const reports = reviewList().filter((c) => c.source === "fuentes");
  // Keep the accepted outcome of a removed report without restoring its source or review card.
  return planDia.withCarriedReports(effectivePlan(S.plan_update, S.decisions, reports), S.carriedReports, S.decisions, reports);
}
const planItem = (id) => programPlan()?.items.find((i) => i.id === id);
const reviewReady = () => Boolean(S.changes && S.plan_update);
const fuente = (id) => S.fuentes.fuentes.find((f) => f.id === id);
// Evidencias with the fuente that sent them, so a card can name it.
const evidencias = () => S.fuentes.evidencias.map((e) => {
  const f = fuente(e.fuente_id);
  return { ...e, tipo: f?.tipo, formato: f?.formato, titulo: f?.titulo, recibido_at: f?.recibido_at, simulado: f?.simulado };
});
const orqRevision = (id) => S.orq?.revisiones?.find((r) => r.id === id);
// A card the orchestrator made only from the other sources, with no change of the walkthrough behind it.
const cardFromRevision = (r) => ({
  id: r.id, kind: r.constraint_id ? "restriccion" : "partida", source: "fuentes", item_id: r.item_id ?? null,
  constraint_id: r.constraint_id ?? null, front_id: r.front_id ?? item(r.item_id)?.front_id ?? null,
  verdict: r.cambio?.a ? "avance" : "sin_cambio", to: r.cambio?.a ?? null, before: null, after: null,
  avance_pct: r.avance_pct,
});
function reviewList() {
  const local = reviewCards(S.changes, S.plan_update?.items, evidencias(), R?.evidenceSignal);
  if (!S.orq?.revisiones?.length) return local;
  const byCard = new Map(local.map((c) => [c.id, c]));
  return S.orq.revisiones.map((r) => byCard.get(r.id) ?? (r.change_id ? change(r.change_id) : cardFromRevision(r))).filter(Boolean);
}
const cardEvidence = (c) => (c.kind === "partida" ? evidencias().filter((e) => e.item_id === c.item_id) : []);
// The strongest report on a partida, with who sent it: "WhatsApp de Jorge (capataz)".
const reportOf = (itemId) => {
  const e = evidencias().filter((x) => x.item_id === itemId).sort((a, b) => (b.confianza ?? 0) - (a.confianza ?? 0))[0];
  return e && { ...e, from: e.tipo === "foto" ? "la foto de obra" : (e.titulo || "otra fuente").replace(" · ", " de ") };
};
function recommendationOf(c) {
  const r = orqRevision(c.id);
  if (r?.recomendacion) return { ...r.recomendacion, razonamiento: r.razonamiento ?? "reglas" };
  const rec = R?.recommend(c.source === "fuentes" ? null : c, cardEvidence(c));
  return rec && { ...rec, razonamiento: "reglas" };
}
const orqWorking = () => S.orqBusy;
const planningList = () => R?.planningComments(S.fuentes.planificacion, S.changes, S.fuentes.evidencias) || [];
const dayChanges = () => {
  const list = reviewList();
  const review = new Set(list.map((c) => c.id));
  const readings = (S.changes || []).filter((c) => !review.has(c.id) && BEDROOM_FRONTS.has(c.front_id) && c.verdict !== "no_visto");
  return [...list, ...readings.map((c) => ({ ...c, frontOnly: true }))];
};
const zoneOf = (id) => zoneStatus(id, { changes: [...(S.changes || []), ...reviewList().filter((c) => c.source === "fuentes")], planItems: programPlan()?.items || [], decisions: S.decisions, frontOfItem: (i) => item(i)?.front_id });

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
  if (c.kind === "partida") {
    const status = STATE_LABEL[c.to]?.toLowerCase() ?? c.to;
    const name = item(c.item_id).name;
    return { label: status ? `${name} · ${status}` : name, sub };
  }
  return { label: `${front(c.front_id).name} · ${STATE_LABEL[c.to]?.toLowerCase()}`, sub };
}
const changeTitle = (c) =>
  c.kind === "restriccion" ? constraint(c.constraint_id).description
  : c.kind === "fuera_de_programa" ? `Piso nuevo en el ${front(c.front_id).name.toLowerCase()}`
  : c.item_id ? item(c.item_id).name : front(c.front_id).name;
const observationText = (observed) => observed === "" ? "Sin descripción pública" : observed;
const KIND_WORD = { partida: "Partida", restriccion: "Restricción", fuera_de_programa: "Sin partida en el programa", frente: "Frente" };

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

// Before the review the plan shows the walkthrough readings; after it, the zone of each frente.
function planStatus(id, states = S.front_states) {
  if (reviewReady()) {
    const status = zoneOf(id);
    return { status, ...ZONE[status] };
  }
  let status = "no_visto";
  for (const reading of states || []) {
    if (reading.front_id === id && PLAN_STATUS[reading.state]?.priority > PLAN_STATUS[status].priority) status = reading.state;
  }
  const base = PLAN_STATUS[status];
  if (!states) return S.frontHits.has(id)
    ? { status: "leyendo", label: "Leyendo", color: "#8bbcff" }
    : { status, label: "Sin lectura", color: base.color };
  return { status, label: STATE_LABEL[status], color: base.color };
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
  const { status, label } = planStatus(plan.selected);
  const readings = (S.front_states || []).filter((reading) => reading.front_id === plan.selected);
  const decisions = reviewReady() ? frontDecisionLines(plan.selected) : [];
  detail.innerHTML = `<div class="plan-detail-head"><div><span class="plan-kicker">Frente</span><h3>${esc(selected.name)}</h3></div>
    <span class="plan-badge" data-status="${status}">${label}</span></div>
    ${decisions.length ? `<ul class="plan-decisions">${decisions.join("")}</ul>` : ""}
    ${BEDROOM_FRONTS.has(plan.selected) ? `<p>${icon("bed", 14)} Dormitorio amoblado: solo el estado del frente, sin cuadros</p>` : ""}
    ${readings.length ? `<ul>${readings.map((reading, idx) => {
      const name = constraint(reading.constraint_id)?.description || item(reading.item_id)?.name || (reading.kind === "fuera_de_programa" ? "Fuera de programa" : "Estado del frente");
      return `<li><div><b>${esc(name)}</b><small>${STATE_LABEL[reading.state] || "Sin estado"}</small></div>
        ${planEvidence(reading) ? `<button type="button" data-plan-evidence="${idx}">Ver ${mmss(reading.frame_t)}</button>` : ""}</li>`;
    }).join("")}</ul>` : `<p>${S.front_states ? "No hay observaciones de este frente." : "El estado aparece al terminar la lectura del recorrido."}</p>`}`;
}
function updatePlanReadings() {
  const seen = [...S.frontHits].filter((id) => (S.front_states || S.obs).some((o) => o.front_id === id && o.state !== "no_visto")).length;
  $("#plan-sum").textContent = `${seen} de ${S.obra.fronts.length} frentes vistos`;
  for (const g of $$("#plano-2d [data-plan-front]")) {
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
  for (const g of $$("#plano-2d [data-plan-front]")) g.setAttribute("aria-pressed", String(g.dataset.planFront === id));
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
  $("#plano-2d").innerHTML = planoSvg();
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
  $("#plano-2d").hidden = view !== "2d";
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
    const matrix = $("#plano-2d svg")?.getScreenCTM();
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
    if (plan.placing && plan.view === "2d" && event.target.closest("#plano-2d svg")) {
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
  $("#plano-2d").addEventListener("keydown", (event) => {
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
  for (const zone of [$("#plano-2d"), $("#plan-scene")]) {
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

/* ---------- Tabs ---------- */
function tabStatus(id) {
  if (id === "programa") {
    if (!S.plan_update) return { s: "", t: "sin recorrido de hoy" };
    if (S.aceptado) return { s: "done", t: "actualizado" };
    const n = programPlan().items.filter(i => i.mark === "no_cumplido").length;
    return { s: n ? "warn" : "", t: n ? plural(n, "atrasada", "atrasadas") : "sin atrasos" };
  }
  if (id === "fuentes") {
    const n = S.fuentes.fuentes.length + (S.run && !S.fuentes.fuentes.some((f) => f.tipo === "video") ? 1 : 0);
    return { s: n ? "done" : "", t: n ? plural(n, "fuente", "fuentes") : "agrega el video" };
  }
  if (id === "revisiones") {
    const mode = revisionesMode();
    if (mode === "empty") return { s: "", t: "sin fuentes" };
    if (mode === "reading") return { s: "live", t: !S.run && orqWorking() ? "el orquestador razona" : S.extracted ? `leyendo ${S.readIdx} de ${S.frames.length}` : `cortando · ${S.frames.length} cuadros` };
    const list = reviewList();
    const done = list.filter((c) => S.decisions[c.id]).length;
    return { s: done >= list.length ? "done" : "live", t: `${done} de ${list.length} revisados` };
  }
  if (id === "agentes") {
    if (S.agentes.some((a) => a.estado === "error")) return { s: "warn", t: "un agente falló" };
    if (orqWorking() || S.agentes.some((a) => a.estado === "trabajando")) return { s: "live", t: "trabajando" };
    const n = S.orq?.revisiones?.length ?? 0;
    return { s: "", t: n ? plural(n, "revisión lista", "revisiones listas") : "esperando fuentes" };
  }
  if (id === "manana") return { s: "", t: S.obra?.tomorrow ? dayLabel(S.obra.tomorrow, true) : "plan del día" };
  if (!reviewReady()) return { s: "", t: "después de revisar" };
  return S.aceptado ? { s: "done", t: "aceptado" } : { s: "", t: "por aceptar" };
}
function renderTabbar() {
  $("#tabbar").innerHTML = TABS.map((t) => {
    const st = tabStatus(t.id);
    const on = S.tab === t.id;
    return `<button class="tabb ${st.s} ${on ? "on" : ""}" role="tab" id="tabb-${t.id}" aria-selected="${on}" aria-controls="v-${t.id}" data-tab="${t.id}">
      <span class="ti">${st.s === "done" ? icon("check", 18) : icon(t.icon, 18)}</span><span class="tt"><b>${t.label}</b><small>${esc(st.t)}</small></span></button>`;
  }).join("");
}
function showTab(id) {
  if (S.auto && id !== "revisiones") S.auto.stop = true;
  S.tab = id;
  for (const t of TABS) $(`#v-${t.id}`).hidden = t.id !== id;
  $("#stamp-pop").hidden = true;
  if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
  renderTabbar();
  renderView();
}
function renderView() {
  if (S.tab === "programa") {
    renderSide();
    const key = `${S.run?.id}:${S.aceptado ? "ok" : "propuesta"}`;
    const animate = Boolean(S.plan_update) && renderView.gantt !== key;
    if (animate) renderView.gantt = key;
    renderGantt(animate);
  } else if (S.tab === "revisiones") {
    renderRevisiones(true);
  } else if (S.tab === "agentes") renderAgentes();
  else if (S.tab === "manana") renderTomorrow();
  else if (S.tab === "resumen") renderSummary();
}

/* ---------- Revisiones pendientes: load and read the walkthrough ---------- */
function setLoad(stateCls, { file, bar, msg, small } = {}) {
  $("#load").className = `load ${stateCls}`;
  if (file !== undefined) $("#busy-file").innerHTML = file;
  if (bar !== undefined) $("#busy-bar").style.width = `${bar}%`;
  if (msg !== undefined) $("#busy-msg").innerHTML = `${msg}${small ? `<small>${small}</small>` : ""}`;
}
function startLoading(file) {
  S.loading = true;
  setLoad("busy", { file, bar: 0, msg: "Preparando", small: "" });
  // Whoever is watching the agents stays there; Revisiones shows the reading when they open it.
  if (S.tab === "agentes") renderTabbar();
  else if (S.tab !== "revisiones") showTab("revisiones");
  else renderRevisiones(false);
}
function uploadFile(file) {
  if (!file) return;
  const mb = (file.size / 1e6).toFixed(1).replace(".", ",");
  startLoading(`<b>${esc(file.name)}</b><span>${mb} MB</span>`);
  setLoad("busy", { msg: "Subiendo el video", small: "0 %" });
  const xhr = new XMLHttpRequest();
  S.upload = { name: file.name, mb };
  xhr.open("POST", `/api/recorridos?nombre=${encodeURIComponent(file.name)}`);
  xhr.upload.onprogress = (e) => { if (e.lengthComputable) { const p = Math.round((100 * e.loaded) / e.total); setLoad("busy", { bar: p, msg: "Subiendo el video", small: `${p} %` }); } };
  xhr.upload.onload = () => setLoad("busy cutting", { bar: 0, msg: "Cortando en cuadros con ffmpeg", small: "" });
  xhr.onload = () => {
    if (xhr.status < 300) return;
    let msg = "No se pudo subir el video.";
    try { msg = JSON.parse(xhr.responseText).mensaje || msg; } catch (error) { console.warn(error.message); }
    S.loading = false;
    renderRevisiones(false);
    failure(msg);
  };
  xhr.onerror = () => {
    S.loading = false;
    renderRevisiones(false);
    failure("No se pudo subir el video. Revisa que el servidor siga corriendo.");
  };
  xhr.send(file);
}
async function useExample() {
  startLoading(`<b>Recorrido de ejemplo</b><span>video 2, cuadros ya cortados</span>`);
  setLoad("busy cutting", { msg: "Cargando cuadros" });
  const r = await fetch("/api/recorridos/ejemplo", { method: "POST" });
  if (!r.ok) failure((await r.json()).mensaje);
}
function failure(msg, kind = "") {
  const t = $("#toast");
  t.className = `toast ${kind}`;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(failure.timer);
  failure.timer = setTimeout(() => (t.hidden = true), 7000);
}

const toast = (msg) => failure(msg, "info");

function addTodayFrame(f, i, animate) {
  $("#mosaic").insertAdjacentHTML("beforeend", `<div class="m-tile read ${animate ? "drop-in" : ""}" data-i="${i}"><img src="${frameUrl(S.run.id, f.file)}" alt=""></div>`);
}
function scanShow(frameT, obs) {
  const img = $("#scan-img");
  img.src = frameUrl(S.run.id, fileForT(frameT));
  $("#scan-t").textContent = mmss(frameT);
  const el = $("#scan-marks");
  if (!obs || !obs.box || BEDROOM_FRONTS.has(obs.front_id)) { el.innerHTML = ""; return; }
  const sc = $("#scanner");
  const w = sc.clientWidth || 288, h = sc.clientHeight || 512;
  el.innerHTML = marksHtml(obs.box, w, h, { label: obsLabel(obs), sub: `${front(obs.front_id).name} · confianza ${confWord(obs.confidence)}` });
  el.style.setProperty("--mc", obs.state === "en_curso" ? VERDICT.sin_cambio.color : VERDICT.avance.color);
}
function obsLabel(o) {
  if (o.kind === "restriccion") return `${constraint(o.constraint_id)?.description} · ${STATE_LABEL[o.state].toLowerCase()}`;
  if (o.kind === "partida") return `${item(o.item_id).name} · ${STATE_LABEL[o.state].toLowerCase()}`;
  if (o.kind === "fuera_de_programa") return `Fuera de programa · ${observationText(o.observed)}`;
  return `${front(o.front_id).name} · ${observationText(o.observed)}`;
}
function startBatchScan() {
  if (S.front_states || S.readIdx >= S.frames.length) return;
  const batch = S.frames.slice(S.readIdx, S.readIdx + 8);
  const totalBatches = Math.ceil(S.frames.length / 8);
  $("#scanner").className = "scanner reading";
  $("#scan-state").textContent = `Leyendo ${mmss(batch[0].t)} a ${mmss(batch.at(-1).t)}`;
  $("#scan-batch").textContent = `Lote ${S.batches + 1} de ${totalBatches}`;
}
function onLote({ frames, observaciones, cuadros = [] }, live) {
  S.batches++;
  const publicTimes = new Set(cuadros.filter((f) => f.private === false).map((f) => f.t));
  for (const t of frames) {
    if (!publicTimes.has(t)) continue;
    const i = S.frames.findIndex((f) => f.t === t);
    if (i !== -1) addTodayFrame(S.frames[i], i, live);
  }
  S.readIdx = Math.max(S.readIdx, S.frames.findIndex((f) => f.t === frames.at(-1)) + 1);
  for (const o of observaciones) {
    S.obs.push(o);
    const i = S.frames.findIndex((f) => f.t === o.frame_t);
    $(`.m-tile[data-i="${i}"]`)?.classList.add("hit");
    addObs(o, live, publicTimes.has(o.frame_t));
    S.frontHits.add(o.front_id);
  }
  updatePlanReadings();
  updateReadCounts();
  setLoad("busy reading", { bar: S.frames.length ? (100 * S.readIdx) / S.frames.length : 0, msg: "Leyendo cada cuadro", small: `${S.readIdx} de ${S.frames.length}` });
  const best = observaciones.filter((o) => publicTimes.has(o.frame_t) && o.box && !BEDROOM_FRONTS.has(o.front_id)).sort((a, b) => b.confidence - a.confidence)[0];
  if (best && live) {
    $("#scanner").className = "scanner";
    $("#scan-state").textContent = `${front(best.front_id).name}: ${STATE_LABEL[best.state].toLowerCase()}`;
    scanShow(best.frame_t, best);
    setTimeout(() => { if (!S.front_states) startBatchScan(); }, 1100);
  } else if (live) startBatchScan();
  renderTabbar();
}
function addObs(o, live, publicFrame) {
  const feed = $("#feed");
  const shot = !publicFrame || BEDROOM_FRONTS.has(o.front_id) || !o.box
    ? `<div class="shot nofoto" style="width:40px;height:72px;border-radius:6px">${icon(BEDROOM_FRONTS.has(o.front_id) ? "bed" : "eyeoff", 18)}</div>`
    : shotHtml({ walkthrough_id: S.run.id, frame: fileForT(o.frame_t), box: o.box }, 40, 72, { anim: false, frontId: o.front_id, color: o.state === "en_curso" ? VERDICT.sin_cambio.color : VERDICT.avance.color });
  const what = o.kind === "restriccion" ? constraint(o.constraint_id)?.description : o.kind === "partida" ? item(o.item_id).name : o.kind === "fuera_de_programa" ? "Fuera de programa" : front(o.front_id).name;
  feed.insertAdjacentHTML("afterbegin", `<div class="obs" style="${live ? "" : "animation:none"}">${shot}<div class="obs-body">
    <div class="obs-top"><span class="chip front">${esc(front(o.front_id).name)}</span><span class="chip state ${o.state}">${STATE_LABEL[o.state]}</span>
    <span class="conf" title="confianza">${confWord(o.confidence)}<i style="--c:${Math.round(o.confidence * 100)}%"></i></span></div>
    <div class="obs-text"><b>${esc(what)}</b> · ${esc(observationText(o.observed))}</div></div></div>`);
  while (feed.children.length > 4) feed.lastElementChild.remove();
}
function updateReadCounts() {
  $("#read-count").textContent = S.frames.length ? `${S.readIdx} de ${S.frames.length} leídos` : "";
  $("#obs-count").textContent = S.obs.length ? `${S.obs.length} observaciones` : "";
}
function onListo() {
  S.readIdx = S.frames.length;
  S.frontHits = new Set(S.front_states.filter((s) => s.state !== "no_visto").map((s) => s.front_id));
  const best = S.front_states.filter((s) => s.box && s.frame && !BEDROOM_FRONTS.has(s.front_id)).sort((a, b) => b.confidence - a.confidence)[0];
  $("#scanner").className = "scanner ready";
  $("#scan-state").textContent = `Lectura lista · ${S.front_states.length} estados`;
  $("#scan-batch").textContent = "";
  if (best) scanShow(best.frame_t, best);
  setLoad("busy done", { bar: 100, msg: `${icon("check", 22)}Lectura lista`, small: "comparando con el recorrido anterior" });
  updateReadCounts();
  updatePlanReadings();
}

/* ---------- Revisiones pendientes: one card per change, accept, reject or leave por revisar ---------- */
const OPTION = {
  aceptar: { label: "Aceptar", decision: "aceptado" },
  rechazar: { label: "Rechazar", decision: "rechazado" },
  por_revisar: { label: "Por revisar", decision: "por_revisar" },
};
const DECIDED = {
  aceptado: { icon: "check", stamp: "Aceptado", was: "Ya aceptado", fly: "fly-right" },
  rechazado: { icon: "x", stamp: "Rechazado", was: "Ya rechazado", fly: "fly-left" },
  por_revisar: { icon: "clock", stamp: "Por revisar", was: "Quedó por revisar", fly: "fly-down" },
};
const CASO_TEXT = {
  con_avance: "Estaba en la planificación de hoy y hay evidencia de avance.",
  sin_informacion: "Estaba en la planificación de hoy y ninguna fuente informa nada.",
  sin_avance: "Estaba en la planificación de hoy, pero las fuentes dicen que no avanzó o retrocedió.",
  fuera_de_plan: "Avanzó sin estar en la planificación de hoy.",
};
// Before the walkthrough is read, cards can still come from the other sources alone.
function revisionesMode() {
  const list = reviewList();
  if (!reviewReady() && (S.run || S.loading)) return "reading";
  if (!S.run && orqWorking() && !S.orq?.revisiones?.length) return "reading";
  if (!reviewReady() && !list.length) return "empty";
  return S.reviewIdx >= list.length ? "done" : "review";
}
const cardTitle = (c) => (c.item_id ? item(c.item_id).name : changeTitle(c));
function renderRevisiones(animate) {
  const mode = revisionesMode();
  $("#av-empty").hidden = mode !== "empty";
  $("#av-reading").hidden = mode !== "reading";
  $("#av-review").hidden = mode !== "review";
  $("#av-done").hidden = mode !== "done";
  const list = reviewList();
  $("#av-sub").textContent = {
    empty: () => "Agrega el video del recorrido o los mensajes de la obra en Fuentes",
    reading: () => (!S.run && orqWorking() ? "El orquestador cruza lo que entregaron los agentes y razona cada revisión" : "El modelo lee cada cuadro con los frentes, partidas y restricciones de la obra"),
    review: () => `${reviewReady() ? `${dayLabel(S.prev.date, true)} contra hoy, ${dayLabel(S.obra.today, true)}. ` : ""}Acepta, rechaza o deja por revisar cada cambio que informan las fuentes`,
    done: () => "Revisaste los cambios de hoy",
  }[mode]();
  $("#pips").innerHTML = mode === "review" || mode === "done" ? list.map((c, i) => {
    const d = S.decisions[c.id];
    const glyph = d ? (d === "por_revisar" ? "?" : icon(DECIDED[d].icon, 14)) : i + 1;
    return `<button class="pip ${d || ""} ${i === S.reviewIdx ? "on" : ""}" data-pip="${i}" aria-current="${i === S.reviewIdx}" aria-label="Cambio ${i + 1}: ${d ? DECIDED[d].stamp.toLowerCase() : "sin revisar"}">${glyph}</button>`;
  }).join("") : "";
  if (mode === "review") renderReviewCard(animate);
  if (mode === "done") renderDayClose();
  renderAuto();
}
function sourcesOf(c) {
  return panel.cardSources({
    change: c, evidence: cardEvidence(c), sources: S.fuentes, obra: S.obra,
    itemId: c.item_id || constraint(c.constraint_id)?.item_id || programItemOf(c)?.id,
    frame: c.after?.frame && frameUrl(c.after.walkthrough_id, c.after.frame),
    video: S.fuentes.fuentes.find((f) => f.id === "video-" + S.run?.id)?.media,
    time: mmss(c.after?.frame_t || 0), observed: observationText(c.observed_after)
  });
}
const programItemOf = (c) => S.plan_update?.items.find((i) => i.evidence_change_ids.includes(c.id)) || (c.source === "fuentes" ? S.plan_update?.items.find((i) => i.id === c.item_id) : null);
function recommendationHtml(rec) {
  if (!rec) return "";
  const key = RAZON[rec.razonamiento] ? rec.razonamiento : "reglas";
  return `<div class="rv-rec ${rec.opcion}"><small>Recomendación del agente: <b>${OPTION[rec.opcion].label}</b><span class="rv-src ${key}" title="${RAZON[key].long}">${RAZON[key].label}</span></small><p>${esc(rec.motivo)}</p></div>`;
}
// Where a recommendation's reasoning came from (AGENTES.md, section 3).
const RAZON = {
  modelo: { label: "Razonó el modelo", long: "El orquestador razonó esta revisión con el modelo" },
  cache: { label: "Modelo · caché", long: "Respuesta del modelo guardada en la caché" },
  reglas: { label: "Reglas", long: "Sin modelo: la recomendación sale de las reglas" },
};
function planningNote(c) {
  const comentarios = orqRevision(c.id)?.comentarios?.filter((x) => x?.texto);
  if (comentarios?.length) return `<div class="rv-notes"><small>Comentarios</small>${comentarios.map((x) => `<p>${esc(x.texto)}</p>`).join("")}</div>`;
  const note = c.kind === "partida" && planningList().find((p) => p.item_id === c.item_id);
  if (!note) return "";
  return `<div class="rv-notes"><small>Comentarios</small><p>${CASO_TEXT[note.caso]}</p>${note.meta ? `<p class="rv-meta">Meta del día: ${esc(note.meta)}</p>` : ""}</div>`;
}
// Planned (or progressed) partidas that no card covers: reported at the end of the deck and in Resumen.
function planningLeftoversHtml() {
  const carded = new Set(reviewList().filter((c) => c.kind === "partida").map((c) => c.item_id));
  const rest = planningList().filter((p) => !carded.has(p.item_id));
  if (!rest.length) return "";
  const source = fuente(S.fuentes.planificacion.fuente_id);
  return `<section class="plan-notes"><div class="panel-h"><b>Comentarios de la planificación</b><span>${esc(source?.titulo || "Planificación del día")}</span></div>
    <ul>${rest.map((p) => `<li class="${p.caso}"><b>${esc(item(p.item_id)?.name || "Partida sin nombre")}</b><span>${CASO_TEXT[p.caso]}</span>${p.meta ? `<small>Meta del día: ${esc(p.meta)}</small>` : ""}</li>`).join("")}</ul></section>`;
}
function renderReviewCard(animate) {
  const list = reviewList();
  const c = list[S.reviewIdx];
  const v = VERDICT[c.verdict];
  const wipe = $("#wipe");
  const W = wipe.clientWidth || 320, H = wipe.clientHeight || 569;
  const hasFrames = Boolean(c.before?.frame || c.after?.frame);
  const evs = cardEvidence(c);
  const photo = !hasFrames && evs.find((e) => e.media);
  wipe.classList.toggle("no-frames", !hasFrames);
  wipe.classList.toggle("source-only", !hasFrames);
  wipe.style.setProperty("--mc", v.color);
  const before = hasFrames && changeLabel(c, "before"), after = hasFrames && changeLabel(c, "after");
  $("#wipe-before").innerHTML = hasFrames ? shotHtml(c.before, W, H, { color: "#d9d3c3", label: before.label, anim: animate, frontId: c.front_id }) : "";
  $("#wipe-after").innerHTML = hasFrames
    ? shotHtml(c.after, W, H, { color: v.color, label: after.label, sub: after.sub, anim: animate, frontId: c.front_id, align: "right" })
    : photo
      ? `<div class="shot photo" style="width:${W}px;height:${H}px"><img src="${esc(photo.media)}" alt="Foto de ${esc(photo.titulo || "la fuente")}" draggable="false"><span class="photo-tag">${esc(photo.titulo || "Foto")}</span></div>`
      : `<div class="wipe-empty">${c.source === "fuentes" ? "No se vio en el recorrido de hoy: solo lo informan otras fuentes" : "Sin cuadros públicos para comparar"}</div>`;
  if (S.prev) $("#wipe-tag-l").textContent = `${dayLabel(S.prev.date)} · antes`;
  $("#wipe-tag-r").textContent = `Hoy ${dayLabel(S.obra.today)}`;
  if (animate && hasFrames) {
    wipe.classList.remove("glide");
    wipe.style.setProperty("--split", "100%");
    requestAnimationFrame(() => requestAnimationFrame(() => { wipe.classList.add("glide"); wipe.style.setProperty("--split", "42%"); }));
  } else wipe.style.setProperty("--split", "42%");

  const rec = recommendationOf(c);
  const sources = panel.sourceLines(sourcesOf(c), { esc, icon });
  const d = S.decisions[c.id];
  const said = c.source === "fuentes" ? evs.find((e) => e.texto) : null;
  $("#rv-head").innerHTML = `
    <div class="rv-top"><span class="verdict ${c.verdict}">${c.verdict === "fuera_de_programa" ? icon("star", 18) : ""}${v.label}</span><span class="of"><b>${S.reviewIdx + 1}</b> de ${list.length}</span></div>
    <h2 class="cd-title">${esc(cardTitle(c))}</h2>
    <div class="cd-sub">${c.kind === "restriccion" ? `Restricción: ${esc(constraint(c.constraint_id)?.description || "sin nombre")}` : KIND_WORD[c.kind]} · ${esc(front(c.front_id)?.name || "Frente sin nombre")}</div>`;
  $("#rv-body").innerHTML = `
    ${recommendationHtml(rec)}
    ${said ? `<p class="rv-obs"><small>Dice el mensaje</small>${esc(panel.textoFuente(said.texto))}</p>` : c.source === "fuentes" ? "" : `<p class="rv-obs"><small>Hoy se ve</small>${esc(observationText(c.observed_after))}</p>`}
    ${impactHtml(c)}
    ${sources.length ? `<div class="sources-wrap"><small>Fuentes</small><ul class="sources">${sources.join("")}</ul></div>` : ""}
    ${planningNote(c)}
    ${d ? `<div class="rv-was ${d}">${icon(DECIDED[d].icon, 16)}${DECIDED[d].was}: puedes cambiarlo</div>` : ""}`;
  for (const btn of $$(".rv-btn")) btn.classList.toggle("rec", OPTION[rec?.opcion]?.decision === btn.dataset.decision);
  const card = $("#rv-card");
  card.classList.remove("fly-left", "fly-right", "fly-down", "enter");
  if (animate) { void card.offsetWidth; card.classList.add("enter"); }
}
// What the change means for the program: the stamp it backs on the Gantt.
function impactHtml(c) {
  const pu = S.plan_update;
  if (!pu) return "";
  const pi = programItemOf(c);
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
async function decide(decision, { agent = false } = {}) {
  if (S.deciding || revisionesMode() !== "review" || (S.auto && !agent)) return;
  S.deciding = true;
  const c = reviewList()[S.reviewIdx];
  if (S.decisions[c.id] !== decision) {
    const previousDecisions = S.decisions;
    const previousAcceptance = S.aceptado;
    const previousCarried = S.carriedReports;
    S.decisions = { ...S.decisions, [c.id]: decision };
    const previous = S.aceptado?.plan_aceptado?.items ?? S.carriedReports;
    S.carriedReports = previous.filter((i) => i.report_id && i.id !== c.item_id);
    S.aceptado = null;
    try {
      const response = await fetch("/api/revision/decision", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: c.id, decision }),
      });
      if (!response.ok) throw new Error((await response.json()).mensaje);
    } catch {
      Object.assign(S, { decisions: previousDecisions, aceptado: previousAcceptance, carriedReports: previousCarried, deciding: false });
      failure("No se pudo guardar la decisión. Vuelve a intentarlo.");
      return;
    }
  }
  const card = $("#rv-card");
  card.classList.add(DECIDED[decision].fly);
  await sleep(330);
  const list = reviewList();
  const next = list.findIndex((x, i) => i > S.reviewIdx && !S.decisions[x.id]);
  S.reviewIdx = next < 0 ? list.length : next;
  S.deciding = false;
  renderRevisiones(true);
  renderTabbar();
}
/* ---------- Revisiones: the agent applies its own recommendations, card by card, in view ---------- */
// What "Aplicar lo recomendado" will press: each undecided card, in deck order, with the agent's option.
function recommendedQueue() {
  return reviewList().filter((c) => !S.decisions[c.id])
    .map((c) => ({ id: c.id, decision: OPTION[recommendationOf(c)?.opcion]?.decision }))
    .filter((q) => q.decision);
}
function renderAuto() {
  const btn = $("#rv-auto"), bar = $("#rv-auto-bar");
  if (!btn || !bar) return;
  const left = revisionesMode() === "review" ? recommendedQueue().length : 0;
  btn.hidden = Boolean(S.auto) || !left;
  bar.hidden = !S.auto;
  if (S.auto) $("#rv-auto-text").textContent = `El agente aplica lo recomendado · ${Math.min(S.auto.done + 1, S.auto.total)} de ${S.auto.total}`;
}
async function agentPoint(target) {
  const cursor = $("#agent-cursor");
  target.scrollIntoView({ block: "nearest", behavior: "smooth" });
  await sleep(220);
  const r = target.getBoundingClientRect();
  cursor.hidden = false;
  cursor.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px)`;
  await sleep(760);
}
async function applyRecommended() {
  if (S.auto || S.deciding || revisionesMode() !== "review") return;
  const queue = recommendedQueue();
  if (!queue.length) return;
  S.auto = { stop: false, done: 0, total: queue.length };
  const from = $("#rv-auto").getBoundingClientRect();
  $("#agent-cursor").style.transform = `translate(${from.left + from.width / 2}px, ${from.top + from.height / 2}px)`;
  document.body.classList.add("agent-on");
  renderAuto();
  try {
    for (const { id, decision } of queue) {
      if (S.auto.stop || S.tab !== "revisiones") break;
      const idx = reviewList().findIndex((c) => c.id === id);
      if (idx < 0 || S.decisions[id]) continue;
      if (S.reviewIdx !== idx) { S.reviewIdx = idx; renderRevisiones(true); await sleep(260); }
      $(".rv-rec")?.classList.add("agent-reading");
      const btn = $(`.rv-btn[data-decision="${decision}"]`);
      await agentPoint(btn);
      if (S.auto.stop) break;
      btn.classList.add("agent-press");
      await sleep(300);
      btn.classList.toggle("agent-press", false);
      if (S.auto.stop || S.tab !== "revisiones") break;
      await decide(decision, { agent: true });
      S.auto.done++;
      renderAuto();
    }
  } finally {
    $("#agent-cursor").hidden = true;
    document.body.classList.toggle("agent-on", false);
    const done = S.auto.done;
    S.auto = null;
    for (const el of $$(".rv-rec.agent-reading")) el.classList.toggle("agent-reading", false);
    renderAuto();
    if (done) toast(`El agente aplicó ${plural(done, "recomendación", "recomendaciones")}. Puedes cambiar cualquiera.`);
  }
}
function renderDayClose() {
  const list = reviewList();
  const n = (d) => list.filter((c) => S.decisions[c.id] === d).length;
  const pending = list.length - n("aceptado") - n("rechazado") - n("por_revisar");
  $("#av-done").innerHTML = `<div class="close-card">
    <span class="close-ico">${icon("check", 34)}</span>
    <h2>Cierre del día</h2>
    <p>Revisaste ${plural(list.length - pending, "cambio", "cambios")} de hoy. Lo rechazado no entra al programa y lo que queda por revisar mantiene su estado anterior.</p>
    <div class="close-counts">
      <div class="cc yes"><b>${n("aceptado")}</b><span>${icon("check", 18)}${n("aceptado") === 1 ? "aceptado" : "aceptados"}</span></div>
      <div class="cc no"><b>${n("rechazado")}</b><span>${icon("x", 18)}${n("rechazado") === 1 ? "rechazado" : "rechazados"}</span></div>
      <div class="cc rev"><b>${n("por_revisar")}</b><span>${icon("clock", 18)}por revisar</span></div>
      ${pending ? `<div class="cc"><b>${pending}</b><span>sin revisar</span></div>` : ""}
    </div>
    ${planningLeftoversHtml()}
    <button class="btn primary big" data-tab="resumen">Ver resumen${icon("arrowRight", 22)}</button>
    <button class="link-btn" id="rv-again">Revisar de nuevo</button>
  </div>`;
}
function initWipe() {
  const wipe = $("#wipe");
  let drag = false;
  const set = (e) => { const r = wipe.getBoundingClientRect(); wipe.style.setProperty("--split", `${clamp(((e.clientX - r.left) / r.width) * 100, 0, 100)}%`); };
  wipe.addEventListener("pointerdown", (e) => { if (wipe.classList.contains("no-frames")) return; drag = true; wipe.classList.remove("glide"); wipe.setPointerCapture(e.pointerId); set(e); });
  wipe.addEventListener("pointermove", (e) => drag && set(e));
  wipe.addEventListener("pointerup", () => (drag = false));
}

/* ---------- Programa: two views of the Gantt ---------- */
// Principal: the lookahead with the day's stamps on today's line. Más detalle: real against plan,
// dependencies, slack and the next milestone (holguras.js).
let schedule, panel, ag, planDia;
function renderGantt(animate = false) {
  const detail = S.ganttView === "detalle";
  const mode = $("#gantt-mode");
  if (mode) {
    mode.innerHTML = detail ? `${icon("back", 18)}Vista principal` : `Más detalle${icon("arrowRight", 18)}`;
    mode.ariaPressed = String(detail);
  }
  if (detail) renderGanttDetail();
  else renderGanttMain(animate);
  renderPlanStatus();
}
function renderGanttDetail() {
  const { chart, kpis } = schedule.scheduleHtml(S.obra, programPlan(), {
    esc, extraName: u => front(u.front_id).name + " · " + observationText(u.observed),
    followup: followupHtml,
  });
  $("#gantt").innerHTML = chart;
  $("#kpis").innerHTML = kpis;
  schedule.drawLinks($("#gantt .schedule"));
}

const G_START = "2026-12-18", G_END = "2026-12-30";
const GROUP_LABEL = { por_revisar: "Por revisar", no_cumplido: "No cumplido", fuera_de_programa: "Fuera de programa", cumplido: "Cumplido" };
// Rows of the main view: the four groups of the day first, then the partidas still ahead in the lookahead.
function ganttLayout() {
  const byStart = (a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id);
  const ahead = (shown) => S.obra.items.filter((it) => !shown.has(it.id) && (followupsFor(it.id).length || (it.end >= G_START && it.start <= G_END))).sort(byStart);
  const pu = programPlan();
  if (!pu) return { groups: null, rows: ahead(new Set()).map((it) => ({ it })) };
  const { groups } = schedule.forecast(S.obra, pu);
  const rows = [], shown = new Set();
  for (const key of Object.keys(GROUP_LABEL)) {
    const list = key === "fuera_de_programa" ? groups[key] : groups[key].map((r) => r.item).sort(byStart);
    if (!list.length) continue;
    rows.push({ group: key, n: list.length });
    for (const x of list) {
      if (key === "fuera_de_programa") rows.push({ unplanned: x });
      else { rows.push({ it: x }); shown.add(x.id); }
    }
  }
  const rest = ahead(shown);
  if (rest.length && rows.length) rows.push({ group: "proximas" });
  return { groups, rows: [...rows, ...rest.map((it) => ({ it }))] };
}
function renderMainKpis(groups) {
  if (!groups) {
    $("#kpis").innerHTML = `<div class="kpi empty">${icon("clock", 20)}<span>Programa de la obra, sin sellos: falta leer el recorrido de hoy</span></div>`;
    return;
  }
  const k = [["por_revisar", "?", "var(--violet)"], ["no_cumplido", MARK.no_cumplido.glyph, MARK.no_cumplido.color], ["fuera_de_programa", MARK.fuera_de_programa.glyph, MARK.fuera_de_programa.color]];
  $("#kpis").innerHTML = k.map(([key, glyph, color]) =>
    `<div class="kpi count ${key}"><span class="kpi-st" style="--sc:${color}">${glyph}</span><b>${groups[key].length}</b><span>${GROUP_LABEL[key]}</span></div>`).join("");
}
function renderGanttMain(animate) {
  const el = $("#gantt");
  const { groups, rows } = ganttLayout();
  renderMainKpis(groups);
  const n = diffDays(G_START, G_END) + 1;
  const scroller = el.parentElement;
  const W = el.clientWidth;
  const labelWidth = innerWidth <= 640 ? 190 : Math.max(280, Math.min(440, Math.round(W * 0.4)));
  const LW = Math.min(labelWidth, Math.floor(W / 2));
  const pu = programPlan();
  const dw = (W - LW) / n;
  const today = S.obra.today, tomorrow = S.obra.tomorrow;
  const ti = diffDays(G_START, today);
  const xOf = (iso) => LW + diffDays(G_START, iso) * dw;
  const todayX = LW + (ti + 0.5) * dw;
  el.style.setProperty("--lw", `${LW}px`);
  el.style.setProperty("--notes-width", `${Math.min(W, Math.max(0, (scroller?.clientWidth ?? W) - 2))}px`);

  let h = `<div class="g-head"><div class="g-corner"><b>Partida</b><span><i class="lg-seen"></i>visto</span><span><i class="lg-rep"></i>informado</span></div>`;
  for (let i = 0; i < n; i++) {
    const iso = addDays(G_START, i), d = parseDay(iso), we = [0, 6].includes(d.getUTCDay());
    const walk = iso === S.prev?.date || iso === today;
    h += `<div class="g-day ${we ? "we" : ""} ${iso === today ? "today" : ""} ${iso === tomorrow ? "tomorrow" : ""}"><span>${iso === today ? "hoy" : DAYS[d.getUTCDay()]}${walk ? `<i class="cam" title="Recorrido">${icon("video", 13)}</i>` : ""}</span><b>${d.getUTCDate()}</b></div>`;
  }
  h += `</div><div class="g-body">`;
  for (let i = 0; i < n; i++) {
    const iso = addDays(G_START, i), we = [0, 6].includes(parseDay(iso).getUTCDay());
    h += `<div class="g-col ${we ? "we" : ""} ${iso === today ? "today" : ""}" style="left:${LW + i * dw}px;width:${dw}px"></div>`;
  }
  h += `<div class="g-today" style="left:${todayX}px"></div>`;

  let stampIndex = 0;
  const stampHtml = (x, mark, ref) => {
    const m = MARK[mark];
    return `<button class="stamp ${mark} ${animate ? "fall" : ""}" data-ref="${ref}" data-mark="${mark}" style="left:${x}px;--sc:${m.color};animation-delay:${animate ? 300 + stampIndex++ * 140 : 0}ms" aria-label="${m.word}">${m.glyph}</button>`;
  };
  const notesHtml = (tail, followup = "") => tail || followup
    ? `<div class="g-notes">${tail ? `<div class="stamp-tail ${animate ? "fall" : ""}">${tail}</div>` : ""}${followup}</div>`
    : "";
  for (const row of rows) {
    if (row.group) {
      h += row.group === "proximas"
        ? '<div class="g-group proximas" aria-hidden="true"></div>'
        : `<div class="g-group ${row.group}"><b>${GROUP_LABEL[row.group]}</b><span>${row.n}</span></div>`;
      continue;
    }
    if (row.unplanned) {
      const u = row.unplanned;
      h += `<div class="g-row star"><div class="g-row-main"><div class="g-lab"><b>★ Piso nuevo en el ${esc(front(u.front_id).name.replace("Hall", "hall"))}</b><span>Fuera de programa · ¿quién lo hizo? ¿es adicional?</span></div>${stampHtml(todayX, "fuera_de_programa", `change:${u.change_id}`)}</div>`;
      h += notesHtml(`<span class="sw-word" style="color:${MARK.fuera_de_programa.ink}">${MARK.fuera_de_programa.word}</span><span class="disc star">${esc(observationText(u.observed))}</span>`) + "</div>";
      continue;
    }
    const it = row.it;
    const pi = pu?.items.find((x) => x.id === it.id);
    const dev = pi && ["no_cumplido", "sin_evidencia"].includes(pi.mark);
    const fullX0 = xOf(it.start), fullX1 = xOf(addDays(it.end, 1));
    const x0 = Math.max(fullX0, LW), x1 = Math.min(fullX1, W);
    const libs = (pu?.constraints || []).filter((c) => constraint(c.id)?.item_id === it.id);
    const rejTitle = pi?.rejected ? ` title="Rechazado por la OT: la lectura de hoy no cuenta en el programa"` : "";
    const unstamped = !pi || MARK[pi.mark] ? "" : pi.rejected ? '<i class="g-unstamped rej">rechazado por la OT</i>' : pi.por_revisar ? '<i class="g-unstamped rev">por revisar</i>' : '<i class="g-unstamped">(sin sello)</i>';
    h += `<div class="g-row ${dev ? "dev" : ""} ${pi?.rejected ? "rej" : ""} ${pi?.por_revisar ? "rev" : ""}"${rejTitle}><div class="g-row-main"><div class="g-lab"><b title="${esc(it.name)}">${esc(it.name)}</b><span>${esc(front(it.front_id)?.name || "")} · ${esc(actor(it.responsible_id)?.name || "")}</span>${unstamped}</div>`;
    if (x1 > x0) {
      h += `<div class="g-bar ${fullX0 < LW ? "clipped" : ""}" style="left:${x0}px;width:${x1 - x0 - 4}px"${rejTitle}>`;
      if (pi && !pi.rejected && !pi.por_revisar && pi.seen_progress !== null) {
        const sx = fullX0 + (pi.seen_progress / 100) * (fullX1 - fullX0) - x0;
        const w = Math.max(0, Math.min(sx, x1 - x0 - 4));
        h += `<div class="g-seen" data-w="${w}" style="--sc:${SEEN_FILL[pi.mark] || "var(--blue)"};width:${animate ? 0 : w}px"></div>`;
      } else if (pi && !pi.rejected && !pi.por_revisar) {
        h += `<div class="g-seen dashed" style="width:100%"></div>`;
      }
      const rep = pi?.rejected ? null : pi?.reported_progress ?? it.reported_progress;
      if (pi && rep !== null && rep !== undefined) {
        const rx = clamp(fullX0 + (rep / 100) * (fullX1 - fullX0) - x0 - 4, 1, x1 - x0 - 6);
        h += `<span class="g-rep" style="left:${rx}px" title="Informado ${rep} %"></span>`;
      }
      h += `</div>`;
    }
    let tail = "";
    if (pi) {
      const m = MARK[pi.mark];
      if (m) {
        const sx = ti >= diffDays(G_START, it.start) && ti <= diffDays(G_START, it.end) ? todayX : clamp(todayX, x0 + 20, x1 - 20);
        h += stampHtml(sx, pi.mark, `item:${it.id}`);
      }
      const rep = pi.rejected ? null : pi.reported_progress ?? it.reported_progress;
      tail = m ? `<span class="sw-word" style="color:${m.ink || m.color}">${m.word}</span>` : "";
      if (pi.discrepancy === "sobre_informado") tail += `<span class="disc over">informado ${pi.reported_progress} % · visto ${STATE_LABEL[pi.seen_state].toLowerCase()}</span>`;
      else if (pi.discrepancy === "sub_informado") tail += `<span class="disc under">${icon("arrowDown", 13).replace("ico-svg", "ico-svg up")}se ve más de lo informado (${pi.reported_progress} %)</span>`;
      else if (!pi.rejected && !pi.por_revisar && pi.seen_state === "no_visto" && rep) tail += `<span class="disc none">informado ${rep} % · sin cuadro que lo respalde</span>`;
      if (pi.report_id) tail += `<span class="disc src">${icon("check", 13)}según ${esc(reportOf(it.id)?.from || "otra fuente")}, aceptado por la OT</span>`;
    }
    if (libs.length) {
      tail += `<div class="g-lib">${icon("check", 14)}<span>${libs.map((c) => esc(constraint(c.id).description)).join(" · ")} · <em>liberada hoy</em></span></div>`;
    }
    h += "</div>" + notesHtml(tail, followupHtml(it.id)) + "</div>";
  }
  h += `</div>`;
  el.innerHTML = h;
  if (scroller && scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = Math.max(0, todayX - LW - 40);
  if (animate) {
    $$(".stamp-tail.fall", el).forEach((t, i) => (t.style.animationDelay = `${500 + i * 140}ms`));
    requestAnimationFrame(() => requestAnimationFrame(() => $$(".g-seen[data-w]", el).forEach((s, i) => { s.style.transitionDelay = `${200 + i * 140}ms`; s.style.width = `${s.dataset.w}px`; })));
  }
}
function renderPlanStatus() {
  const el = $("#plan-status");
  if (!S.plan_update) { el.hidden = true; return; }
  el.hidden = false;
  el.className = `plan-status ${S.aceptado ? "ok" : ""}`;
  el.innerHTML = S.aceptado
    ? `${icon("check", 18)}Programa actualizado · aceptado por ${esc(actor(S.aceptado.accepted_by).name)} a las ${clockOf(S.aceptado.accepted_at)}`
    : `${icon("clock", 18)}Propuesta: el programa no se actualiza hasta que la OT acepte`;
}
function showStampPop(btn) {
  const [kind, id] = btn.dataset.ref.split(":");
  const pop = $("#stamp-pop");
  let c, title, text, extra = "";
  let reportId = null;
  if (kind === "item") {
    const pi = planItem(id), it = item(id);
    const report = pi.report_id && reportOf(id);
    reportId = pi.report_id || null;
    c = report ? null : change(pi.evidence_change_ids[0]);
    title = it.name;
    text = report ? `"${report.texto}"` : c ? observationText(c.observed_after) : "";
    const rep = pi.reported_progress;
    extra = report
      ? `Informado ${rep ?? "—"} % · ${STATE_LABEL[pi.seen_state].toLowerCase()} según ${report.from}`
      : `Informado ${rep ?? "—"} % · visto ${pi.seen_progress === null ? "sin cuadro" : pi.seen_progress + " %"} (${STATE_LABEL[pi.seen_state].toLowerCase()})`;
  } else {
    c = change(id);
    title = `Piso nuevo en el ${front(c.front_id).name.replace("Hall", "hall")}`;
    text = S.plan_update.unplanned.find((u) => u.change_id === id)?.question || observationText(c.observed_after);
  }
  const d = reportId ? S.decisions[reportId] : c && S.decisions[c.id];
  const m = MARK[btn.dataset.mark];
  const narrow = innerWidth < 640;
  const w = narrow ? 110 : 180, h = narrow ? 196 : 320;
  const media = reportId && reportOf(id)?.media;
  const shot = media
    ? `<div class="shot" style="width:${w}px;height:${h}px"><img src="${esc(media)}" alt="" draggable="false"></div>`
    : shotHtml(c?.after, w, h, { color: c ? VERDICT[c.verdict].color : "#fff", anim: true, frontId: c?.front_id });
  const foot = c?.after ? `Cuadro ${mmss(c.after.frame_t)} del recorrido de hoy · confianza ${confWord(c.confidence)}`
    : reportId ? "Sin cuadro del recorrido: lo respalda el reporte que aceptó la OT" : "Sin cuadro: se pide una foto";
  pop.innerHTML = `${shot}
    <div class="pop-body"><span class="verdict ${c?.verdict || (reportId ? "avance" : "no_visto")}" style="height:32px;font-size:15px">${m.glyph} ${m.word}</span><h3>${esc(title)}</h3><p>${esc(text)}</p>
    ${extra ? `<p style="color:var(--ink)">${esc(extra)}</p>` : ""}
    ${d === "aceptado" ? `<p class="pop-ok">${icon("check", 15)}Aceptado por la OT</p>` : ""}
    <small>${foot}</small></div>`;
  const r = btn.getBoundingClientRect();
  pop.hidden = false;
  const ph = pop.offsetHeight, pw = pop.offsetWidth;
  pop.style.left = `${clamp(r.right + 14, 10, innerWidth - pw - 10)}px`;
  pop.style.top = `${clamp(r.top + r.height / 2 - ph / 2, 80, innerHeight - ph - 10)}px`;
}

/* ---------- Programa: side lists ---------- */
// Internal ids such as (P03) or (R07) are dropped from texts a person reads.
const cleanText = (t) => String(t || "").replace(/\s*\((?:[PRKMCA]\d{2}(?:,\s*)?)+\)/g, "").trim();
const AVISO_ORDER = { en_riesgo: 0, confirmar: 1, depende: 2 };
let reviewedRisks, matchesFollowup;
const tomorrowCards = () => S.plan_update && S.manana
  ? reviewedRisks({ obra: S.obra, changes: S.changes ?? [], plan: S.plan_update, risks: S.manana, decisions: S.decisions,
    observaciones: evidencias().filter((e) => e.tipo === "whatsapp" && e.simulado === false) })
  : S.manana ?? [];
function headline(m) {
  if (!m.reasons.length) return item(m.item_id).name;
  if (m.reasons[0].type === "bloqueo_informado") return m.reasons[0].text;
  if (m.reasons[0].type === "doble_asignacion") {
    const other = m.reasons[0].refs.map((id) => item(id)?.name).filter(Boolean);
    return `La cuadrilla también tiene a cargo ${other.join(" y ")}.`;
  }
  return cleanText(m.reasons[0].text.split(":")[0]);
}
const followTarget = (m, cards) => (m.follow.length ? m : cards.find((x) => x.id === m.blocked_by && x.follow.length));
const msgFor = (risk, follow) => S.seguimiento.find((s) => matchesFollowup(s, risk.id, follow));
function followupsFor(itemId) {
  if (!S.seguimiento.length) return [];
  const risks = tomorrowCards();
  const risk = risks.find((m) => m.item_id === itemId);
  return risks.flatMap((target) => {
    const own = target === risk;
    const blocked = target.id === risk?.blocked_by || item(target.item_id).blocks_access && (!risk || target.blocked_by !== risk.id) && target.reasons.some((reason) =>
      reason.type === "acceso_bloqueado" && reason.refs.includes(itemId));
    if (!own && !blocked) return [];
    const messages = target.follow.map((f) => msgFor(target, f)).filter(Boolean);
    if (!messages.length) return [];
    const responded = messages.length === target.follow.length && messages.every((m) => m.reply);
    const sentReasons = [...new Set(messages.map((m) => cleanText(m.blocker || m.text || m.request)).filter(Boolean))];
    const reason = !own ? `Depende de ${item(target.item_id).name.toLowerCase()}`
      : sentReasons.join(" · ") || headline(target);
    return [{ status: responded ? "Con respuesta" : "En espera", reason, responded }];
  });
}
function followupHtml(itemId) {
  return followupsFor(itemId).map((followup) =>
    `<div class="g-followup ${followup.responded ? "answered" : ""}"><strong>Hoy · ${followup.status} en esta vista</strong><span>${esc(followup.reason)}</span></div>`).join("");
}
function renderSide() {
  const el = $("#side");
  el.hidden = Boolean(S.plan_update);
  if (!S.plan_update) {
    const busy = S.run || S.loading;
    el.innerHTML = `<div class="cta">
      <span class="cta-ico">${icon("video", 34)}</span>
      <h3>${busy ? "Leyendo el recorrido de hoy" : "Falta el recorrido de hoy"}</h3>
      <p>${busy ? `${S.readIdx} de ${S.frames.length || "…"} cuadros leídos. Al terminar verás el avance en la carta Gantt.` : "Carga el recorrido para comparar lo que se hizo con lo planificado."}</p>
      <button class="btn primary" data-tab="${busy ? "revisiones" : "fuentes"}">${busy ? "Ver la lectura" : "Cargar el recorrido de hoy"}${icon("arrowRight", 20)}</button>
    </div>`;
    return;
  }
  el.innerHTML = "";
}

let tomorrowView;
const attendance = { crews: [], photos: [], busy: false, call: null, error: "" };

function attendanceSection() {
  const call = attendance.call;
  const phone = call?.transporte === "telefono";
  const callStatus = call?.resultado || (phone
    ? `Llamando al celular de ${call.destinatario}`
    : `Llamada lista en pantalla${call?.destinatario ? ` · ${call.destinatario}` : ""}`);
  let fallback;
  if (call?.derivacion) {
    const worker = call.derivacion.trabajador.split(" ")[0];
    const foreman = call.destinatario.split(" ")[0];
    const reason = call.derivacion.motivo === "sin_numero"
      ? `${worker} no tiene número autorizado`
      : `No puedo llamar al celular de ${worker}`;
    fallback = `${reason}; ${phone ? `llamo a ${foreman}` : `el recordatorio queda listo para ${foreman}`}`;
  }
  return `<section class="sl avisos">
    <h3>${icon("users", 18)}Marcajes pendientes de hoy</h3>
    <p class="sl-note">Revisé la tarja de hoy. Puedo avisarle a cada trabajador o llamar a su capataz si no tengo un número autorizado.</p>
    ${attendance.crews.map(crew => `<div class="aviso">
      <div class="av-main"><b>${esc(crew.nombre)}</b>
        <small>Detecté ${crew.trabajadores.length} sin marcaje: ${esc(new Intl.ListFormat("es-CL").format(crew.trabajadores.map(w => w.nombre)))}</small>
        ${crew.trabajadores.map(worker => `<button class="tr-btn" data-marcaje="${esc(crew.id)}"
          data-worker="${esc(worker.id)}" ${attendance.busy ? "disabled" : ""}>Avisar a ${esc(worker.nombre)}</button>`).join("")}
      </div>
      <button class="aviso-btn" data-marcaje="${esc(crew.id)}" ${attendance.busy ? "disabled" : ""}>
        Llamar a ${esc(crew.nombre.split(" ")[0])}
      </button>
    </div>`).join("")}
    ${attendance.photos.length ? `<h3>${icon("camera", 18)}Fotos de avance pendientes</h3>
      ${attendance.photos.map(worker => `<div class="aviso">
        <div class="av-main"><b>${esc(worker.nombre)} no ha subido la foto del avance de hoy al grupo de WhatsApp</b></div>
        <button class="aviso-btn" data-marcaje="${esc(worker.capataz_id)}" data-worker="${esc(worker.id)}" data-photo
          ${attendance.busy ? "disabled" : ""}>Llamar a ${esc(worker.nombre.split(" ")[0])}</button>
      </div>`).join("")}` : ""}
    <div role="status">
      ${attendance.busy ? '<p class="sl-note">Preparando recordatorio…</p>' : ""}
      ${attendance.error ? `<p class="sl-note">${esc(attendance.error)}</p>` : ""}
      ${call ? `<p class="sl-note"><b>${esc(callStatus)}</b></p>
        ${fallback ? `<p class="sl-note">${esc(fallback)}</p>` : ""}
        ${call.apertura ? `<p id="recordatorio-marcaje" class="sl-note" tabindex="-1">${esc(call.apertura)}</p>` : ""}
        ${call.pantalla ? `<p><a class="tr-btn" href="${esc(call.pantalla)}" target="_blank" rel="noopener">Abrir llamada</a>
          ${call.transporte === "webrtc" ? `<a class="tr-btn" href="${esc(call.telefono)}" target="_blank" rel="noopener">Abrir teléfono en el navegador</a>` : ""}</p>` : ""}
        ${call.apertura && !call.pantalla && !call.resultado ? '<a class="tr-btn" href="#recordatorio-marcaje">Abrir llamada</a>' : ""}
        ${call.apertura && !call.resultado ? `<button class="tr-btn" id="confirmar-marcaje" ${attendance.busy ? "disabled" : ""}>Recibido</button>` : ""}
      ` : ""}
    </div>
  </section>`;
}

async function loadAttendance() {
  try {
    const response = await fetch("/api/llamadas/marcajes");
    if (!response.ok) throw new Error("No se pudo leer la tarja");
    const { cuadrillas, fotos = [] } = await response.json();
    attendance.crews = cuadrillas;
    attendance.photos = fotos;
  } catch {
    attendance.error = "No se pudo leer la tarja.";
  }
  if (S.tab === "manana") renderTomorrow();
}

async function attendanceAction(crew, worker, photo) {
  if (attendance.busy) return;
  attendance.busy = true;
  attendance.error = "";
  if (crew) attendance.call = null;
  renderTomorrow();
  try {
    const base = "/api/llamadas/marcajes";
    const response = await fetch(crew ? base : `${base}/${encodeURIComponent(attendance.call.llamada_id)}/confirmar`, {
      method: "POST", headers: { "content-type": "application/json" },
      ...(crew && { body: JSON.stringify({ capataz_id: crew, worker_id: worker, ...(photo && { motivo: "foto_pendiente" }) }) }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.mensaje || "No se pudo completar la llamada");
    attendance.call = crew ? result : { ...attendance.call, ...result };
    if (crew && result.apertura && "speechSynthesis" in window) {
      const message = new SpeechSynthesisUtterance(result.apertura);
      message.lang = "es-CL";
      speechSynthesis.speak(message);
    }
  } catch (err) {
    attendance.error = err.message;
  } finally {
    attendance.busy = false;
    if (S.tab === "manana") renderTomorrow();
  }
}

function renderTomorrow() {
  const cards = tomorrowCards();
  const av = cards.filter((m) => m.status in AVISO_ORDER).sort((a, b) => AVISO_ORDER[a.status] - AVISO_ORDER[b.status]).map((m) => {
    const st = STATUS[m.status];
    const target = followTarget(m, cards);
    const sent = target ? target.follow.map((f) => msgFor(target, f)).filter(Boolean) : [];
    const allSent = target && sent.length >= target.follow.length;
    const replied = allSent && sent.every((msg) => msg.reply);
    const blocker = m.status === "depende" && cards.find((x) => x.id === m.blocked_by);
    const sub = blocker ? `Depende de ${item(blocker.item_id).name.toLowerCase()}` : headline(m);
    const recipient = target && actor(target.follow[0].to_id);
    const team = recipient?.specialty || recipient?.role.split(" (")[0];
    const btn = !target ? "" : allSent
      ? `<button class="aviso-btn sent" data-wa="${target.id}">${icon(replied ? "check" : "clock", 18)}<span>${replied ? "Respondió" : "Esperando"}</span></button>`
      : `<button class="aviso-btn" data-wa="${target.id}">${icon("whatsapp", 20)}<span>Seguir<small>${esc(team)}</small></span></button>`;
    return `<div class="aviso" style="--kc:${st.kc};--kc-ink:${st.ink}"><div class="av-main"><span class="av-st"><i></i>${st.label}</span><b>${esc(item(m.item_id).name)}</b><small>${esc(sub)}</small></div>${btn}</div>`;
  });
  $("#v-manana").innerHTML = tomorrowView(S.obra, programPlan(), S.decisions, cards, {
    esc, dayLabel, icon, changes: S.changes, confirmed: Boolean(S.aceptado),
  }) + attendanceSection() +
    `<section class="sl avisos"><h3>${icon("whatsapp", 18)}Avisos para hoy<b>${av.length}</b></h3>
      <p class="sl-note">${av.length ? "Avisos listos para enviar" : "Reviso el plan de mañana para preparar los avisos."}</p>
      ${av.length ? av.join("") : `<p class="sl-empty">${S.manana ? "Sin riesgos para mañana" : S.run || S.loading ? "Calculando los riesgos de mañana" : "Carga el recorrido en Fuentes para ver los avisos."}</p>`}
    </section>`;
}

/* ---------- WhatsApp follow-up (phone sheet) ---------- */
function openPhone(risk, idx) {
  const { to_id, text, blocker } = risk.follow[idx];
  S.phone = { manana_id: risk.id, to_id, request: text, blocker, idx };
  $("#sheet").hidden = false;
  renderPhone();
}
function closePhone() {
  S.phone = null;
  $("#phone").classList.remove("in");
  $("#sheet").hidden = true;
}
function followCard(id) {
  const m = tomorrowCards().find((x) => x.id === id);
  if (!m?.follow.length) return;
  const next = m.follow.findIndex((f) => !msgFor(m, f));
  openPhone(m, next < 0 ? 0 : next);
}
function renderPhone(anim = true) {
  const el = $("#phone");
  const m = tomorrowCards().find((x) => x.id === S.phone.manana_id);
  const f = m.follow[S.phone.idx];
  const who = actor(f.to_id);
  const msg = msgFor(m, f);
  let chat = `<span class="ph-day">Hoy</span><span class="ph-notice">Preparé este aviso a partir del recorrido de hoy. El mensaje queda en esta vista.</span>`;
  if (msg) {
    chat += `<div class="bub out">${esc(msg.text)}<span class="meta">${clockOf(msg.sent_at)} <span class="ticks ${anim ? "" : "read"}" id="ticks">${ticksSvg(!anim)}</span></span></div>`;
    if (msg.reply) chat += `<div class="bub in"><span class="sim-tag">Ejemplo de respuesta</span>${esc(msg.reply.text)}<span class="meta">${clockOf(msg.reply.at)}</span></div>`;
    else chat += `<span class="ph-wait" id="ph-wait" ${anim ? "hidden" : ""}><i></i>Esperando respuesta</span>`;
  }
  el.innerHTML = `<div class="ph-band">Seguimiento de avisos</div>
    <div class="ph-head"><span class="ph-ava">${initials(who.name)}</span><div class="ph-title"><b>${esc(who.name)}</b><span>${esc(who.role)}${who.specialty ? ` · ${esc(who.specialty)}` : ""}</span></div>${m.follow.length > 1 ? `<span class="ph-n">${S.phone.idx + 1} de ${m.follow.length}</span>` : ""}</div>
    <div class="ph-chat" id="ph-chat">${chat}</div>
    ${msg ? (msg.reply ? "" : `<button class="ph-reply" id="ph-reply">Ver ejemplo de respuesta de ${esc(who.name.split(" ")[0])}</button>`)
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
  const phone = S.phone;
  const m = tomorrowCards().find((x) => x.id === phone.manana_id);
  const f = m?.follow[phone.idx];
  if (!f || !matchesFollowup(phone, m.id, f)) return closePhone();
  $("#ph-send").disabled = true;
  const r = await fetch("/api/seguir", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ manana_id: m.id, to_id: f.to_id, blocker: phone.blocker, request: phone.request, decisiones: S.decisions, text: $("#ph-input")?.value }) });
  const body = await r.json();
  if (!r.ok) return failure(body.mensaje);
  S.seguimiento = [...S.seguimiento.filter((s) => s.id !== body.mensaje.id), body.mensaje];
  if (S.tab === "manana") renderTomorrow();
  if (S.phone !== phone) return;
  renderPhone(true);
  const ticks = $("#ticks");
  await sleep(700);
  ticks.innerHTML = ticksSvg(true);
  await sleep(1100);
  ticks.classList.add("read");
  await sleep(400);
  $("#ph-wait")?.removeAttribute("hidden");
  if (S.tab === "manana") renderTomorrow();
}
async function simulateReply() {
  const phone = S.phone;
  const m = tomorrowCards().find((x) => x.id === phone.manana_id);
  const f = m?.follow[phone.idx];
  const msg = f && matchesFollowup(phone, m.id, f) && msgFor(m, f);
  if (!msg) return closePhone();
  $("#ph-reply").disabled = true;
  $("#ph-wait")?.remove();
  $("#ph-chat").insertAdjacentHTML("beforeend", `<span class="typing" id="typing"><i></i><i></i><i></i></span>`);
  $("#ph-chat").scrollTop = 1e6;
  const r = await fetch(`/api/seguir/${msg.id}/respuesta`, { method: "POST" });
  const body = await r.json();
  if (!r.ok) return failure(body.mensaje);
  await sleep(1300);
  Object.assign(msg, body.mensaje);
  if (S.phone === phone) renderPhone(false);
  if (S.tab === "manana") renderTomorrow();
}

/* ---------- Resumen: the plano by progress and the acceptance ---------- */
const decisionOf = (c) => c.frontOnly ? "frente" : S.decisions[c.id] || "pendiente";
const DECISION = {
  aceptado: { glyph: icon("check", 16), word: "aceptado" },
  rechazado: { glyph: icon("x", 16), word: "rechazado" },
  por_revisar: { glyph: "?", word: "por revisar" },
  pendiente: { glyph: "·", word: "sin revisar" },
  frente: { glyph: icon("bed", 16), word: "estado del frente" },
};
function renderSummary() {
  const side = $("#sum-side");
  updatePlanReadings();
  if (!reviewReady()) {
    $("#sum-legend").innerHTML = "";
    side.innerHTML = `<div class="cta"><span class="cta-ico">${icon("plan", 34)}</span><h3>El resumen aparece después de revisar</h3><p>Primero el agente lee el recorrido de hoy y tú aceptas, rechazas o dejas por revisar cada avance.</p><button class="btn primary" data-tab="revisiones">Ir a Revisiones pendientes${icon("arrowRight", 20)}</button></div>`;
    return;
  }
  const zones = Object.keys(byId.fronts).map(zoneOf);
  $("#sum-legend").innerHTML = Object.entries(ZONE).map(([z, { label, color }]) => `<span><i class="lg" style="--room-tone:${color}"></i>${label}<b>${zones.filter((v) => v === z).length}</b></span>`).join("");
  const list = dayChanges();
  const n = (d) => list.filter((c) => decisionOf(c) === d).length;
  const rows = list.map((c) => {
    const d = decisionOf(c);
    return `<div class="dc ${d}"><i>${DECISION[d].glyph}</i><div><b>${esc(changeTitle(c))}</b><small>${esc(front(c.front_id).name)} · ${VERDICT[c.verdict].label.toLowerCase()}</small></div><em>${DECISION[d].word}</em></div>`;
  }).join("");
  side.innerHTML = `
    <div class="sum-counts">
      <div class="cc yes"><b>${n("aceptado")}</b><span>${icon("check", 16)}aceptados</span></div>
      <div class="cc no"><b>${n("rechazado")}</b><span>${icon("x", 16)}rechazados</span></div>
      <div class="cc rev"><b>${n("por_revisar")}</b><span>${icon("clock", 16)}por revisar</span></div>
      <div class="cc"><b>${n("pendiente")}</b><span>sin revisar</span></div>
    </div>
    <button class="btn ghost report-btn" id="report-btn">${icon("doc", 20)}Generar reporte diario<small>Hoja A4 para imprimir, armada sin modelo</small></button>
    <div class="panel-h"><b>Cambios del día</b><span>${plural(list.length, "cambio", "cambios")}</span></div>
    <div class="dc-list">${rows}</div>
    ${planningLeftoversHtml()}
    <button class="btn ghost" data-tab="manana">Ver acciones de mañana</button>
    ${S.aceptado
      ? `<div class="acc-done">${icon("check", 26)}<div>Programa actualizado<small>Aceptado por ${esc(actor(S.aceptado.accepted_by).name)} (OT) a las ${clockOf(S.aceptado.accepted_at)}</small></div></div>`
      : `<button class="btn primary big" id="accept-btn" ${S.accepting ? "disabled" : ""}>${icon("check", 22)}Aceptar actualización del programa</button><div class="acc-note">Lo rechazado no entra y lo que queda por revisar mantiene su estado anterior. Lo que no revisaste entra como lo leyó el agente. El programa no se actualiza hasta que la OT acepte.</div>`}`;
}
// The day's decisions on one frente, for the plan detail once the review is ready.
function frontDecisionLines(id) {
  const cs = dayChanges().filter((c) => c.front_id === id);
  const late = planGroups(programPlan().items).late.filter(pi => item(pi.id).front_id === id);
  const lateOf = (c) => late.find((pi) => pi.evidence_change_ids.includes(c.id));
  return [
    ...late.filter((pi) => !cs.some((c) => pi.evidence_change_ids.includes(c.id)))
      .map((pi) => `<li class="late"><i>${MARK[pi.mark].glyph}</i><span>${esc(item(pi.id).name)}</span><em>${MARK[pi.mark].word}</em></li>`),
    ...cs.map((c) => {
      const d = decisionOf(c), pi = lateOf(c);
      return `<li class="${d}"><i>${DECISION[d].glyph}</i><span>${esc(changeTitle(c))}${pi ? `<small>${MARK[pi.mark].word}</small>` : ""}</span><em>${DECISION[d].word}</em></li>`;
    }),
  ];
}
function restoreAcceptance({ aceptado, decisiones, plan_aceptado }) {
  S.aceptado = aceptado ? { ...aceptado, plan_aceptado } : null;
  S.carriedReports = aceptado ? [] : plan_aceptado?.items ?? [];
  S.decisions = { ...decisiones };
}
async function acceptPlan() {
  if (S.accepting || S.aceptado || S.deciding) return;
  const decisions = S.decisions;
  const acceptedPlan = programPlan();
  S.accepting = true;
  $("#accept-btn").disabled = true;
  try {
    const r = await fetch("/api/plan/aceptar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ decisiones: decisions, plan_aceptado: acceptedPlan }),
    });
    const body = await r.json();
    if (!r.ok) return failure(body.mensaje);
    if (S.decisions !== decisions) return;
    S.aceptado = { ...body, plan_aceptado: acceptedPlan };
  } catch {
    return failure("No se pudo confirmar la actualización del programa. Vuelve a intentarlo.");
  } finally {
    S.accepting = false;
    const button = $("#accept-btn");
    if (button) button.disabled = false;
  }
  showTab("manana");
}

/* ---------- Events ---------- */
function resetRun() {
  $("#mode-cache").hidden = true;
  Object.assign(S, { run: null, frames: [], total: 0, extracted: false, readIdx: 0, batches: 0, obs: [], frontHits: new Set(), front_states: null, changes: null, plan_update: null, manana: null, seguimiento: [], aceptado: null, carriedReports: [], decisions: {}, reviewIdx: 0, deciding: false });
  plan.showModel = true;
  plan.period = "r2";
  for (const button of $$("[data-plan-period]")) button.setAttribute("aria-pressed", String(button.dataset.planPeriod === plan.period));
  refreshPlanModel();
  $("#mosaic").innerHTML = "";
  $("#feed").innerHTML = "";
  $("#scanner").className = "scanner";
  $("#scan-state").textContent = "Esperando cuadros";
  $("#scan-img").removeAttribute("src");
  $("#scan-marks").innerHTML = "";
  $("#scan-t").textContent = $("#scan-batch").textContent = "";
  closePlanMedia();
  updatePlanReadings();
  closePhone();
  updateReadCounts();
}

// The review starts at the first card without a decision.
function focusFirstOpen() {
  const list = reviewList();
  const i = list.findIndex((c) => !S.decisions[c.id]);
  S.reviewIdx = i < 0 ? list.length : i;
}
function setFuentes(payload) {
  S.fuentes = { fuentes: payload?.fuentes || [], evidencias: payload?.evidencias || [], planificacion: payload?.planificacion || null };
  if (!S.synced || S.reviewIdx >= reviewList().length) focusFirstOpen();
  renderTabbar();
  if (S.tab === "revisiones") renderRevisiones(false);
  else if (S.tab !== "fuentes") renderView();
}
async function mountSources() {
  try {
    const { mountFuentes } = await import("./fuentes.js");
    mountFuentes($("#tab-fuentes"), { onVideo: uploadFile, onVideoEjemplo: useExample, onCambio: setFuentes });
  } catch (error) {
    console.warn("Fuentes muestra solo el video: no se pudo cargar fuentes.js", error);
    $("#fuentes-video").hidden = false;
    return;
  }
  const r = await fetch("/api/fuentes");
  if (r.ok) setFuentes(await r.json());
  else failure("No se pudieron leer las fuentes de hoy. Revisa que el servidor siga corriendo.");
}

/* ---------- Agentes: the information agents, the orchestrator and the live log (encargo 5) ---------- */
const agentName = (tipo) => S.agentes.find((a) => a.tipo === tipo)?.nombre ?? `Agente ${String(tipo).replaceAll("_", " ")}`;
// An observation id as a short quote with its source: the frame of the walkthrough or the evidencia.
function citeOf(id) {
  if (id.startsWith("obs-video-")) {
    const c = (S.changes || []).find((x) => id.endsWith(`-${x.id}`));
    return c && { texto: observationText(c.observed_after || c.observed_before), de: `Video del recorrido${c.after ? ` · ${mmss(c.after.frame_t)}` : ""}` };
  }
  const e = S.fuentes.evidencias.find((x) => x.id === id);
  return e && { texto: panel.textoFuente(e.texto) || "Foto sin texto", de: fuente(e.fuente_id)?.titulo || agentName(e.tipo) };
}
const cite = (ids = []) => ids.map(citeOf);
async function loadAgentes() {
  try {
    const res = await fetch("/api/agentes");
    if (!res.ok) return;
    S.agentes = (await res.json()).agentes ?? [];
  } catch {
    return;
  }
  renderTabbar();
  if (S.tab === "agentes") renderAgentes();
}
// The log, the agents and the revisions as the server has them now. A new walkthrough resets the run's
// event log but not the agents' log, so the routes are the source and live events only add to them.
const logKey = ({ event, data }) => `${event}|${data.at}|${data.tipo ?? ""}|${data.estado ?? ""}|${data.texto ?? ""}`;
async function syncAgentes() {
  let a, reg, rev;
  try {
    [a, reg, rev] = await Promise.all(["/api/agentes", "/api/agentes/registro", "/api/revisiones"].map((u) => fetch(u).then((r) => (r.ok ? r.json() : null))));
  } catch {
    return;
  }
  if (a) S.agentes = a.agentes ?? [];
  if (reg) {
    const seen = new Set(reg.registro.map(logKey));
    S.registro = [...reg.registro, ...S.registro.filter((e) => !seen.has(logKey(e)))];
    logShown = 0;
  }
  if (rev) { S.orq = rev; S.orqBusy = rev.pendientes > 0; }
  afterOrq();
}
// After a revisiones.actualizadas event: the route says whether more deliveries are still queued.
async function refreshOrq() {
  try {
    const res = await fetch("/api/revisiones");
    if (!res.ok) return;
    const fresh = await res.json();
    S.orq = fresh;
    S.orqBusy = fresh.pendientes > 0;
  } catch {
    return;
  }
  afterOrq();
}
function afterOrq() {
  renderTabbar();
  if (S.tab === "agentes") renderAgentes();
  if (S.tab === "revisiones" && !S.deciding) renderRevisiones(false);
  if (S.tab === "resumen") renderSummary();
}
function pushLog(event, data) {
  // An event can reach both the snapshot of /api/agentes/registro and the live stream.
  const key = logKey({ event, data });
  if (S.registro.slice(-80).some((e) => logKey(e) === key)) return;
  S.registro.push({ event, data });
  if (S.registro.length > 400) { S.registro.splice(0, S.registro.length - 400); logShown = 0; }
  renderTabbar();
  if (S.tab === "agentes") renderAgentes();
}
let logShown = 0;
function renderAgentes() {
  if (!ag) return;
  const vigentes = S.orq ? { ...S.orq, pendientes: orqWorking() ? Math.max(1, S.orq.pendientes || 0) : 0 } : (orqWorking() ? { pendientes: 1 } : null);
  $("#ag-grid").innerHTML = ag.agentesHtml(S.agentes, vigentes, { esc, icon });
  const log = $("#ag-log");
  const grew = logShown > 0 && S.registro.length > logShown && log.children.length > 0;
  if (grew) {
    log.insertAdjacentHTML("beforeend", ag.registroHtml(S.registro.slice(logShown), { esc, nombre: agentName, citar: cite }));
    [...log.children].slice(-(S.registro.length - logShown)).forEach((li, i) => li.style.setProperty("--i", i));
  } else if (S.registro.length !== logShown || !log.children.length) log.innerHTML = ag.registroHtml(S.registro, { esc, nombre: agentName, citar: cite });
  if (S.registro.length !== logShown) log.scrollTop = log.scrollHeight;
  logShown = S.registro.length;
  $("#ag-log-count").textContent = S.registro.length ? plural(S.registro.length, "paso", "pasos") : "";
  $("#ag-live").hidden = !(orqWorking() || S.agentes.some((a) => a.estado === "trabajando"));
  $("#ag-orq").innerHTML = ag.razonamientoHtml(S.orq, { esc, citar: cite });
  const src = ag.RAZONAMIENTO[S.orq?.razonamiento];
  $("#ag-orq-src").textContent = src ? src.long : "";
}
// The daily report, built on the server without the model: GET /api/reporte/diario?formato=html. The
// page always sends its decisions, even none, so a decision changed after accepting reaches the sheet.
function reportUrl() {
  const d = Object.entries(S.decisions).map(([id, v]) => `${id}:${v}`).join(",");
  return `/api/reporte/diario?formato=html&decisiones=${encodeURIComponent(d)}`;
}

const HANDLERS = {
  reinicio: () => { resetRun(); S.registro = []; logShown = 0; syncAgentes(); renderTabbar(); renderView(); },
  "recorrido.creado": (d) => {
    S.run = d;
    refreshPlanModel();
    if (!S.upload) {
      S.loading = true;
      setLoad("busy cutting", { file: `<b>${d.id === "r2" ? "Recorrido de ejemplo" : esc(d.file)}</b><span>${d.id === "r2" ? "video 2, cuadros ya cortados" : ""}</span>`, bar: 0, msg: "Cortando en cuadros", small: "" });
    }
    if (S.tab === "revisiones") renderRevisiones(false);
  },
  "frames.extraido": (d, live) => {
    S.frames.push({ t: d.t, file: d.file });
    S.total = d.total || S.total;
    const n = S.frames.length;
    const done = S.total && n >= S.total;
    if (live) {
      $("#scanner").className = "scanner cutting";
      $("#scan-state").textContent = done ? `${n} cuadros listos` : "Cortando en cuadros";
    }
    setLoad(done ? "busy done" : "busy cutting", { bar: S.total ? (100 * n) / S.total : 50, msg: done ? `${icon("check", 22)}${n} cuadros listos` : `Cuadro ${n} de ${S.total || "…"}`, small: done ? `${mmss(d.t + 2)} de video` : mmss(d.t) });
    if (done) {
      S.extracted = true;
      if (live) startBatchScan();
    }
    renderTabbar();
  },
  "lectura.lote": (d, live) => {
    $("#mode-cache").hidden = d.desde_cache !== true;
    S.extracted = true;
    onLote(d, live);
  },
  "lectura.listo": (d, live) => {
    S.front_states = d.front_states;
    onListo();
    if (live && d.aviso) toast(d.aviso);
    renderTabbar();
  },
  "comparacion.listo": (d) => {
    S.changes = d.changes;
    renderTabbar();
  },
  "plan.propuesto": (d, live) => {
    S.plan_update = d.plan_update;
    focusFirstOpen();
    if (live) renderView();
    renderTabbar();
  },
  "manana.listo": (d, live) => {
    S.manana = d.manana;
    if (live && S.phone) {
      const risk = tomorrowCards().find((m) => m.id === S.phone.manana_id);
      const idx = risk?.follow.findIndex((f) => matchesFollowup(S.phone, risk.id, f));
      if (!(idx >= 0)) closePhone();
      else S.phone.idx = idx;
    }
    if (live && (S.tab === "manana" || S.tab === "programa")) renderView();
    renderTabbar();
  },
  fuentes: (d) => setFuentes(d),
  "agente.estado": (d) => {
    if (!S.agLive) return;
    const a = S.agentes.find((x) => x.tipo === d.tipo);
    if (a) a.estado = d.estado;
    pushLog("agente.estado", d);
    if (d.estado !== "trabajando") loadAgentes();
  },
  "agente.paso": (d) => { if (S.agLive) pushLog("agente.paso", d); },
  "orquestador.paso": (d) => { if (!S.agLive) return; S.orqBusy = true; pushLog("orquestador.paso", d); },
  "revisiones.actualizadas": (d) => { if (!S.agLive) return; S.orq = d; S.orqBusy = false; afterOrq(); refreshOrq(); },
  error: (d) => { failure(d.mensaje); S.loading = false; setLoad(""); if (S.tab === "revisiones") renderRevisiones(false); },
};

function connect() {
  const es = new EventSource("/api/eventos");
  // The replay of a (re)connection is not the agents' log: that comes from the routes once synced.
  es.addEventListener("open", () => { S.agLive = false; });
  es.addEventListener("sync", () => { S.agLive = true; S.registro = []; logShown = 0; syncAgentes(); });
  // The native "error" event of a dropped connection has no data; only the server's events do.
  for (const [name, fn] of Object.entries(HANDLERS)) es.addEventListener(name, (e) => { if (e.data) fn(JSON.parse(e.data), S.synced); });
  es.addEventListener("sync", () => {
    S.synced = true;
    if (S.run && !S.front_states && S.extracted) startBatchScan();
    renderTabbar();
    renderView();
  });
}

/* ---------- Init ---------- */
async function init() {
  $$("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon, Number(el.dataset.size) || 18)));
  const st = await (await fetch("/api/estado")).json();
  [{ tomorrowView }, schedule, panel, ag, planDia, { reviewedRisks, matchesFollowup }] = await Promise.all([import("./manana.js"), import("./holguras.js"), import("./fuentes-panel.js"), import("./agentes.js"), import("./plan-dia.js"), import("./manana-risks.js")]);
  S.obra = st.obra;
  loadAttendance();
  S.prev = st.recorridos.find((r) => r.id === "r1");
  S.modulos = st.modulos;
  byId = {
    fronts: Object.fromEntries(st.obra.fronts.map((x) => [x.id, x])),
    items: Object.fromEntries(st.obra.items.map((x) => [x.id, x])),
    actors: Object.fromEntries(st.obra.actors.map((x) => [x.id, x])),
    constraints: Object.fromEntries(st.obra.constraints.map((x) => [x.id, x])),
  };
  $("#obra-name").textContent = st.obra.name;
  $("#obra-name").title = st.obra.subtitle;
  $("#today-label").textContent = dayLabel(st.obra.today, true);
  $("#prev-meta").textContent = `Se compara con el recorrido anterior: ${dayLabel(S.prev.date, true)} · ${S.prev.frames.length} cuadros · ${mmss(S.prev.frames.at(-1).t + 2)} min`;
  try {
    R = await import("./recomendar.js");
  } catch (error) {
    console.error("No se pudo cargar recomendar.js", error);
    failure("No se pudieron cargar las recomendaciones del agente: las tarjetas salen sin recomendación.");
  }
  initPlan();
  resetRun();
  S.seguimiento = st.seguimiento || [];
  restoreAcceptance(st);
  initWipe();

  const drop = $("#drop");
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); uploadFile(e.dataTransfer.files[0]); });
  $("#file").addEventListener("change", (e) => uploadFile(e.target.files[0]));
  $("#ejemplo").addEventListener("click", useExample);

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab],[data-pip],[data-wa],[data-marcaje],[data-close],[data-decision],#confirmar-marcaje,#rv-again,#rv-auto,#rv-auto-stop,#gantt-mode,#report-btn,#ph-send,#ph-reply,#ph-next,#accept-btn");
    if (!t) return;
    if (t.dataset.tab) showTab(t.dataset.tab);
    else if (t.dataset.pip) { if (S.auto) return; S.reviewIdx = Number(t.dataset.pip); renderRevisiones(true); $("#pips .on").focus({ preventScroll: true }); }
    else if (t.dataset.wa) followCard(t.dataset.wa);
    else if (t.dataset.marcaje) attendanceAction(t.dataset.marcaje, t.dataset.worker, t.hasAttribute("data-photo"));
    else if (t.id === "confirmar-marcaje") attendanceAction();
    else if (t.dataset.close !== undefined) closePhone();
    else if (t.dataset.decision) decide(t.dataset.decision);
    else if (t.id === "rv-again") { S.reviewIdx = 0; renderRevisiones(true); }
    else if (t.id === "rv-auto") applyRecommended();
    else if (t.id === "rv-auto-stop") { if (S.auto) S.auto.stop = true; }
    else if (t.id === "report-btn") window.open(reportUrl(), "_blank", "noopener");
    else if (t.id === "gantt-mode") { S.ganttView = S.ganttView === "detalle" ? "principal" : "detalle"; renderGantt(true); }
    else if (t.id === "ph-send") sendPhone();
    else if (t.id === "ph-reply") simulateReply();
    else if (t.id === "ph-next") {
      const risk = tomorrowCards().find((m) => m.id === S.phone.manana_id);
      if (risk?.follow[S.phone.idx + 1]) openPhone(risk, S.phone.idx + 1);
    }
    else if (t.id === "accept-btn") acceptPlan();
  });
  $("#rv-body").addEventListener("click", e => {
    const button = e.target.closest("[data-source]");
    if (button) panel.openSources(sourcesOf(reviewList()[S.reviewIdx]), Number(button.dataset.source), { esc, obra: S.obra });
  });
  $("#gantt").addEventListener("pointerover", (e) => { const s = e.target.closest("[data-ref]"); if (s) showStampPop(s); });
  $("#gantt").addEventListener("pointerout", (e) => { if (e.target.closest("[data-ref]")) $("#stamp-pop").hidden = true; });
  $("#gantt").addEventListener("focusin", (e) => { const s = e.target.closest("[data-ref]"); if (s) showStampPop(s); });
  $("#gantt").addEventListener("focusout", () => ($("#stamp-pop").hidden = true));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && S.phone) return closePhone();
    if (e.key === "Escape" && S.auto) { S.auto.stop = true; return; }
    if (S.tab !== "revisiones" || S.phone || e.target.matches("textarea, input") || e.target.closest("#rv-body")) return;
    if (e.key === "ArrowRight") decide("aceptado");
    if (e.key === "ArrowLeft") decide("rechazado");
    if (e.key === "ArrowDown" && revisionesMode() === "review") { e.preventDefault(); decide("por_revisar"); }
  });
  addEventListener("resize", () => {
    if (S.tab === "programa") renderGantt();
    if (S.tab === "revisiones" && revisionesMode() === "review") renderReviewCard(false);
  });
  const fromHash = location.hash.slice(1);
  showTab(TABS.some((t) => t.id === fromHash) ? fromHash : "programa");
  connect();
  mountSources();
}
init();
