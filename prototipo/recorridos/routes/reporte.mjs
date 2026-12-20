// Daily report (AGENTES.md, encargo 5): GET /api/reporte/diario gives the day's data and, with
// ?formato=html, an A4 sheet ready to print. It is built from the state without calling the model.
// Before the OT accepts the program it is a draft: the plan is the proposal with the decisions the page
// sends in ?decisiones=id:decision,…; after it accepts, the accepted plan and decisions.
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cleanDecisions } from "../lib/aceptar.mjs";
import { planningComments } from "../lib/recomendar.mjs";

// The slack forecast lives with the page (web/holguras.js) so Programa and the report agree. A copy of the
// server without web/ (server.test.mjs) must still start, so the route says it is missing instead.
let forecast = null;
try {
  ({ forecast } = await import("../web/holguras.js"));
} catch {
  forecast = null;
}

const TEMPLATE = path.join(path.dirname(fileURLToPath(import.meta.url)), "../web/reporte.html");

const DECISION = { aceptado: "Aceptado", rechazado: "Rechazado", por_revisar: "Por revisar", sin_revisar: "Sin revisar" };
const OPCION = { aceptar: "Aceptar", rechazar: "Rechazar", por_revisar: "Por revisar" };
const MARK = { cumplido: "Cumplido", en_plazo: "En plazo", adelantado: "Adelantado", no_cumplido: "No cumplido", sin_evidencia: "Sin evidencia" };
const MANANA = { en_riesgo: "En riesgo", confirmar: "Por confirmar", depende: "Depende de otra partida" };
const CASO = {
  con_avance: "Planificada para hoy y con avance.",
  sin_informacion: "Planificada para hoy y ninguna fuente informa.",
  sin_avance: "Planificada para hoy y sin avance.",
  fuera_de_plan: "Avanzó sin estar en la planificación del día.",
};
// Ends a sentence with a period when its source text has none, so two sentences never run together.
const sentence = (t) => { const x = String(t ?? "").trim(); return !x || /[.!?»"]$/.test(x) ? x : `${x}.`; };
const days = (n) => `${n} ${n === 1 ? "día" : "días"}`;
const dateLabel = (iso) => {
  const s = new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const shortDate = (iso) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("es-CL", { day: "numeric", month: "short", timeZone: "UTC" });
const clock = (iso) => new Date(iso).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Santiago" });

/** "C01:aceptado,C02:rechazado" → { C01: "aceptado", C02: "rechazado" }, dropping anything else. */
export function parseDecisiones(raw) {
  if (!raw) return {};
  return cleanDecisions(Object.fromEntries(String(raw).split(",").map((pair) => pair.split(":")).filter((p) => p.length === 2)));
}

/** The proposal with the OT's decisions on the walkthrough's changes, as the page applies them. */
export function planConDecisiones(pu, decisiones = {}) {
  if (!pu) return null;
  const out = (id) => decisiones[id] === "rechazado" || decisiones[id] === "por_revisar";
  const items = pu.items.map((i) => (i.evidence_change_ids?.length && i.evidence_change_ids.every(out)
    ? { ...i, mark: null, seen_progress: null, gap: null, discrepancy: null, ...(i.evidence_change_ids.some((id) => decisiones[id] === "por_revisar") ? { por_revisar: true } : { rejected: true }) }
    : i));
  return { ...pu, items, constraints: (pu.constraints ?? []).filter((c) => !out(c.evidence_change_id)), unplanned: (pu.unplanned ?? []).filter((u) => !out(u.change_id)) };
}

/**
 * reporteDiario({ obra, state, fuentes, vigentes, decisiones }) → the report's data.
 * state: the server's day state (plan_update, manana, changes, aceptado, plan_aceptado, decisiones). fuentes: /api/fuentes.
 * vigentes: the orchestrator's revisiones. decisiones: the page's, used until the OT accepts.
 */
export function reporteDiario({ obra, state = {}, fuentes = {}, vigentes = {}, decisiones = {} }) {
  // server.mjs keeps { accepted_at, accepted_by } in state.aceptado and the accepted plan and decisions beside it.
  const aceptado = state.aceptado ?? null;
  const decided = aceptado ? state.decisiones ?? {} : decisiones;
  const actor = (id) => obra.actors.find((a) => a.id === id);
  const item = (id) => obra.items.find((i) => i.id === id);
  const front = (id) => obra.fronts.find((f) => f.id === id);

  const revisiones = (vigentes.revisiones ?? []).map((r) => ({
    id: r.id, titulo: r.titulo, frente: front(r.front_id)?.name ?? null,
    recomendacion: OPCION[r.recomendacion?.opcion] ?? null, razonamiento: r.razonamiento ?? "reglas",
    decision: decided[r.id] ?? "sin_revisar",
  }));
  const count = (d) => revisiones.filter((r) => r.decision === d).length;

  const plan = (aceptado && state.plan_aceptado) || planConDecisiones(state.plan_update, decided);
  const f = plan && forecast ? forecast(obra, plan) : null;
  const partidas = (f?.rows ?? []).filter((r) => r.update).map((r) => ({
    id: r.item.id, nombre: r.item.name, frente: front(r.item.front_id)?.name ?? null,
    responsable: actor(r.item.responsible_id)?.name ?? null,
    planificado: r.planned, visto: r.actual, informado: r.item.reported_progress ?? null,
    estado: r.update.rejected ? "Rechazado hoy" : r.update.por_revisar ? "Por revisar" : MARK[r.update.mark] ?? "Sin sello",
  }));
  const atrasos = (f?.rows ?? []).filter((r) => r.delay > 0).sort((x, y) => y.critical - x.critical || y.delay - x.delay).map((r) => ({
    nombre: r.item.name, atraso: days(r.delay), critica: r.critical,
    afecta: r.next.filter((n) => n.shift && r.finish === n.start + n.shift - 1).map((n) => `${n.item.name} +${days(n.shift)}`),
  }));
  const m = f?.milestone;
  const hito = m ? {
    nombre: m.item.name, fecha: shortDate(m.item.start),
    efecto: m.shift ? `Se atrasa ${days(m.shift)}: nueva fecha ${shortDate(m.projected)}` : Number.isFinite(m.margin) ? `En fecha, con ${days(m.margin)} de holgura` : "Sin dependencias",
    atrasado: Boolean(m.shift),
  } : null;

  const conTarjeta = new Set((vigentes.revisiones ?? []).map((r) => r.item_id).filter(Boolean));
  const comentarios = [
    ...(vigentes.revisiones ?? []).flatMap((r) => (r.comentarios ?? []).filter((c) => c?.texto).map((c) => ({ partida: r.titulo, texto: c.texto }))),
    ...planningComments(fuentes.planificacion, state.changes ?? [], fuentes.evidencias ?? [])
      .filter((p) => !conTarjeta.has(p.item_id))
      .map((p) => ({ partida: item(p.item_id)?.name ?? "Partida", texto: `${CASO[p.caso] ?? ""}${p.meta ? ` Meta: ${sentence(p.meta)}` : ""}`.trim() })),
  ];

  const avisos = (state.manana ?? [])
    .filter((a) => a.status !== "listo")
    .map((a) => ({
      partida: item(a.item_id)?.name ?? "Partida", estado: MANANA[a.status] ?? a.status,
      motivo: sentence(a.reasons?.[0]?.text), para: a.follow?.[0] ? actor(a.follow[0].to_id)?.name ?? null : null,
    }));

  const citadas = new Set((vigentes.revisiones ?? []).flatMap((r) => r.recomendacion?.fuente_ids ?? []));
  const lista = fuentes.fuentes ?? [];
  const citas = lista.filter((x) => citadas.has(x.id) || x.tipo === "video").map((x) => ({
    titulo: x.titulo, tipo: x.tipo, recibido: x.recibido_at ? `${shortDate(x.recibido_at)} ${clock(x.recibido_at)}` : null, simulado: x.simulado !== false,
  }));

  return {
    obra: `${obra.name} · ${obra.subtitle}`,
    fecha: obra.today, fecha_texto: dateLabel(obra.today),
    estado: aceptado ? { aceptado: true, texto: `Programa aceptado por ${actor(aceptado.accepted_by)?.name ?? "la OT"} a las ${clock(aceptado.accepted_at)}` }
      : { aceptado: false, texto: "Borrador: falta que la OT acepte la actualización del programa" },
    decisiones: { aceptadas: count("aceptado"), rechazadas: count("rechazado"), por_revisar: count("por_revisar"), sin_revisar: count("sin_revisar"), revisiones },
    partidas, atrasos, hito, comentarios, avisos, fuentes: citas,
    razonamiento: vigentes.razonamiento ?? null,
    generado_sin_modelo: true,
  };
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pct = (n) => (n == null ? "—" : `${n} %`);
// "WhatsApp · Luis (capataz)" and "WhatsApp · Jorge (capataz)" share one line, so the list fits the sheet.
function fuenteGrupos(fuentes) {
  const groups = new Map();
  for (const f of fuentes) {
    const [grupo, ...rest] = String(f.titulo ?? "").split(" · ");
    const detalle = [rest.join(" · "), f.recibido].filter(Boolean).join(" ");
    groups.set(grupo, [...(groups.get(grupo) ?? []), detalle]);
  }
  return [...groups].map(([grupo, list]) => ({ grupo, detalle: list.filter(Boolean).join("; ") }));
}

/** The report's sheet: the template of web/reporte.html with the data in its sections. */
export function reporteHtml(d, template) {
  const dec = d.decisiones;
  const rows = (list, fn, empty) => (list.length ? list.map(fn).join("") : `<li class="none">${empty}</li>`);
  const hoja = `
  <header class="hd">
    <div><small>Reporte diario de obra</small><h1>${esc(d.obra)}</h1><p>${esc(d.fecha_texto)}</p></div>
    <span class="st ${d.estado.aceptado ? "ok" : "draft"}">${esc(d.estado.texto)}</span>
  </header>
  <section class="kpis">
    <div class="ok"><b>${dec.aceptadas}</b>aceptadas</div><div class="no"><b>${dec.rechazadas}</b>rechazadas</div>
    <div class="rev"><b>${dec.por_revisar}</b>por revisar</div><div><b>${dec.sin_revisar}</b>sin revisar</div>
    ${d.hito ? `<div class="goal ${d.hito.atrasado ? "late" : ""}"><small>Próximo hito · ${esc(d.hito.fecha)}</small><b>${esc(d.hito.nombre)}</b>${esc(d.hito.efecto)}</div>` : ""}
  </section>
  <div class="cols">
    <section><h2>Decisiones del día</h2>
      ${dec.revisiones.length ? `<table class="dec"><thead><tr><th>Revisión</th><th>Recomendó</th><th>Decisión</th></tr></thead><tbody>${dec.revisiones.map((r) => `<tr class="${r.decision}"><td>${esc(r.titulo)}</td><td>${esc(r.recomendacion ?? "—")}</td><td>${DECISION[r.decision]}</td></tr>`).join("")}</tbody></table>` : '<p class="none">No hubo revisiones hoy.</p>'}
    </section>
    <section><h2>Avance por partida</h2>
      ${d.partidas.length ? `<table class="av"><thead><tr><th>Partida</th><th>Plan</th><th>Visto</th><th>Inf.</th><th>Estado</th></tr></thead><tbody>${d.partidas.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${pct(p.planificado)}</td><td>${pct(p.visto)}</td><td>${pct(p.informado)}</td><td>${esc(p.estado)}</td></tr>`).join("")}</tbody></table>` : '<p class="none">Sin recorrido de hoy: no hay avance medido.</p>'}
      <h2>Atrasos y efecto en el hito</h2><ul>${rows(d.atrasos, (a) => `<li><b>${esc(a.nombre)}</b> +${esc(a.atraso)}${a.critica ? " · crítica" : ""}${a.afecta.length ? `<small>Mueve: ${esc(a.afecta.join(", "))}</small>` : ""}</li>`, "Sin atrasos estimados.")}</ul>
    </section>
  </div>
  <section><h2>Comentarios de planificación</h2><ul class="notes">${rows(d.comentarios, (c) => `<li><b>${esc(c.partida)}.</b> ${esc(c.texto)}</li>`, "Sin comentarios.")}</ul></section>
  <div class="cols">
    <section><h2>Avisos para mañana</h2><ul>${rows(d.avisos, (a) => `<li><b>${esc(a.partida)}</b> · ${esc(a.estado)}<small>${esc(a.motivo)}${a.para ? ` Avisar a ${esc(a.para)}.` : ""}</small></li>`, "Sin avisos para mañana.")}</ul>
    </section>
    <section><h2>Fuentes citadas</h2><ul class="src">${rows(fuenteGrupos(d.fuentes), (g) => `<li><b>${esc(g.grupo)}</b> ${esc(g.detalle)}</li>`, "Sin fuentes.")}</ul>
      ${d.fuentes.some((x) => x.simulado) ? `<p class="note">${d.fuentes.filter((x) => x.simulado).length} de ${d.fuentes.length} fuentes son simuladas para la demo.</p>` : ""}
    </section>
  </div>
  <footer>Armado sin modelo a partir del estado del día. Las recomendaciones salen del orquestador${d.razonamiento ? ` (${{ modelo: "modelo", cache: "modelo, desde la caché", reglas: "reglas" }[d.razonamiento]})` : ""}; las decisiones son de la oficina técnica.</footer>`;
  return template.replace("<!-- HOJA -->", hoja);
}

export const routes = [
  ["GET", /^\/api\/reporte\/diario$/, async (req, res, url, params, { send, obra, dia, orquestador }) => {
    if (!obra || !dia) return send(res, 503, { mensaje: "El servidor no entrega la obra ni el estado del día a las rutas." });
    if (!forecast) return send(res, 503, { mensaje: "Falta web/holguras.js: sin él el reporte no puede estimar atrasos." });
    const { state, fuentes } = dia();
    const data = reporteDiario({ obra, state, fuentes, vigentes: orquestador.vigentes(), decisiones: parseDecisiones(url.searchParams.get("decisiones")) });
    if (url.searchParams.get("formato") !== "html") return send(res, 200, data);
    const html = reporteHtml(data, await fsp.readFile(TEMPLATE, "utf8"));
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    res.end(html);
  }],
];
