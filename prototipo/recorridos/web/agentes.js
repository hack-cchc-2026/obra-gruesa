// Agentes tab (AGENTES.md, encargo 5): the information agents with their state, the orchestrator, and a
// live log of what each one did. The orchestrator is shown through its own steps, its conclusions and its
// crosses, always citing the observations it used; never the model's raw text.

import { nombreFuente } from "./fuentes.js";

export const ESTADO = {
  esperando: { label: "Esperando", tone: "idle" },
  trabajando: { label: "Trabajando", tone: "live" },
  listo: { label: "Listo", tone: "ok" },
  error: { label: "Error", tone: "bad" },
};

export const RAZONAMIENTO = {
  modelo: { label: "Modelo", long: "Lo razonó el modelo" },
  cache: { label: "Caché", long: "Respuesta del modelo guardada (caché)" },
  reglas: { label: "Reglas", long: "Reglas, sin modelo" },
};

const OPCION = { aceptar: "Aceptar", rechazar: "Rechazar", por_revisar: "Por revisar" };
const LOG_MAX = 120;

/** The orchestrator's state from its vigentes: working while deliveries are queued. */
export function orquestadorEstado(vigentes) {
  if (vigentes?.pendientes > 0) return "trabajando";
  return vigentes?.revisiones?.length ? "listo" : "esperando";
}

/** Clock time of an event, in Chile time: "13:42:05". */
export function horaDe(at) {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "America/Santiago" });
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const badge = (estado) => {
  const e = ESTADO[estado] ?? ESTADO.esperando;
  return `<span class="ag-state ${e.tone}"><i></i>${e.label}</span>`;
};

/** Cards of the orchestrator and every information agent, with state and the files each one read. */
export function agentesHtml(agentes = [], vigentes = null, { esc, icon }) {
  const orq = orquestadorEstado(vigentes);
  const razon = RAZONAMIENTO[vigentes?.razonamiento];
  const n = vigentes?.revisiones?.length ?? 0;
  const orquestador = `<article class="ag-card orq ${ESTADO[orq].tone}" aria-label="Orquestador: ${ESTADO[orq].label}">
    <header><span class="ag-ico">${icon("spark", 20)}</span><b>Orquestador</b>${badge(orq)}</header>
    <p class="ag-desc">Cruza lo que entregan los agentes y recomienda cada revisión.</p>
    <p class="ag-last">${orq === "trabajando" ? `Razonando ${plural(vigentes.pendientes, "entrega", "entregas")}…`
      : n ? `${plural(n, "revisión", "revisiones")} listas${razon ? ` · ${razon.long.toLowerCase()}` : ""}` : "Espera la primera entrega de un agente"}</p>
    <footer><span class="ag-tag model">Usa modelo</span></footer>
  </article>`;
  const cards = agentes.map((a) => {
    const estado = ESTADO[a.estado] ? a.estado : "esperando";
    const last = a.historial?.[0];
    const files = (a.historial ?? []).slice(0, 5);
    return `<article class="ag-card ${ESTADO[estado].tone}" data-agente="${esc(a.tipo)}" aria-label="${esc(a.nombre)}: ${ESTADO[estado].label}">
      <header><span class="ag-ico">${icon(a.tipo === "video" ? "camera" : "doc", 20)}</span><b>${esc(a.nombre)}</b>${badge(estado)}</header>
      ${a.descripcion ? `<p class="ag-desc">${esc(a.descripcion)}</p>` : ""}
      <p class="ag-last">${last ? `Último: ${esc(nombreFuente(last.titulo ?? last.archivo ?? "archivo"))}` : "Todavía no lee nada"}</p>
      ${files.length > 1 ? `<ul class="ag-files">${files.slice(1).map((f) => `<li>${esc(nombreFuente(f.titulo ?? f.archivo ?? "archivo"))}</li>`).join("")}</ul>` : ""}
      <footer>${a.usa_modelo ? '<span class="ag-tag model">Usa modelo</span>' : '<span class="ag-tag">Sin modelo</span>'}</footer>
    </article>`;
  });
  return orquestador + cards.join("");
}

/** Observation ids as short quotes: what was observed and which source said it. */
function citasHtml(ids = [], citar, esc) {
  const citas = citar(ids).filter((c) => c?.texto);
  const rest = ids.length - citas.length;
  if (!citas.length && !rest) return "";
  return `<ul class="ag-cites">${citas.map((c) => `<li><q>${esc(c.texto)}</q><small>${esc(c.de)}</small></li>`).join("")}${rest ? `<li class="more">y ${plural(rest, "observación", "observaciones")} de documentos sin texto en pantalla</li>` : ""}</ul>`;
}

/**
 * The live log: agent steps and state changes, and the orchestrator's steps with the observations they
 * cite. `registro` is the list of { event, data } from /api/agentes/registro or the SSE events.
 * nombre(tipo) names an agent; citar(ids) → [{ texto, de }].
 */
export function registroHtml(registro = [], { esc, nombre, citar }) {
  const rows = registro.slice(-LOG_MAX).map(({ event, data }) => {
    const hora = `<time>${horaDe(data.at)}</time>`;
    if (event === "orquestador.paso") {
      const n = data.observacion_ids?.length ?? 0;
      const cites = n ? `<details><summary>Cita ${plural(n, "observación", "observaciones")}</summary>${citasHtml(data.observacion_ids, citar, esc)}</details>` : "";
      return `<li class="ag-row orq">${hora}<b>Orquestador</b><p>${esc(data.texto)}</p>${cites}</li>`;
    }
    if (event === "agente.estado") {
      const e = ESTADO[data.estado] ?? ESTADO.esperando;
      return `<li class="ag-row state ${e.tone}">${hora}<b>${esc(nombre(data.tipo))}</b><p>${e.label}</p></li>`;
    }
    if (event === "agente.paso") return `<li class="ag-row">${hora}<b>${esc(nombre(data.tipo))}</b><p>${esc(data.texto)}</p></li>`;
    return "";
  }).filter(Boolean);
  if (!rows.length) return '<li class="ag-row empty"><p>Todavía no hay pasos. Agrega fuentes o el recorrido y aquí se ve a cada agente trabajar.</p></li>';
  return rows.join("");
}

/**
 * What the orchestrator concluded: its conclusions, the crosses between sources and one line per revision
 * with its recommendation, the reason and the observations it cites.
 */
export function razonamientoHtml(vigentes, { esc, citar }) {
  const revisiones = vigentes?.revisiones ?? [];
  if (!revisiones.length) return '<p class="ag-none">Cuando llegue la primera entrega, aquí queda lo que razonó el orquestador.</p>';
  const count = (op) => revisiones.filter((r) => r.recomendacion?.opcion === op).length;
  const source = (r) => RAZONAMIENTO[r.razonamiento] ?? RAZONAMIENTO.reglas;
  const conclusiones = vigentes.conclusiones?.length
    ? `<section class="ag-block"><h4>Conclusiones del día</h4><ul class="ag-concl">${vigentes.conclusiones.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>` : "";
  const cruces = vigentes.cruces?.length
    ? `<section class="ag-block"><h4>Cruces entre fuentes</h4><ul class="ag-cross">${vigentes.cruces.map((x) => `<li><p>${esc(x.texto)}</p>${citasHtml(x.observacion_ids, citar, esc)}</li>`).join("")}</ul></section>` : "";
  const lines = revisiones.map((r) => `<li class="${esc(r.recomendacion?.opcion ?? "")}">
      <div class="ag-rev-h"><b>${esc(r.titulo ?? "Revisión")}</b><span class="ag-op">${OPCION[r.recomendacion?.opcion] ?? "Sin recomendación"}</span><span class="ag-src ${esc(r.razonamiento ?? "reglas")}">${source(r).label}</span></div>
      <p>${esc(r.recomendacion?.motivo ?? "")}</p>
      ${r.recomendacion?.observacion_ids?.length ? `<details><summary>Cita ${plural(r.recomendacion.observacion_ids.length, "observación", "observaciones")}</summary>${citasHtml(r.recomendacion.observacion_ids, citar, esc)}</details>` : ""}
    </li>`).join("");
  return `<div class="ag-sum"><b>${plural(revisiones.length, "revisión", "revisiones")}</b><span>${count("aceptar")} aceptar</span><span>${count("rechazar")} rechazar</span><span>${count("por_revisar")} por revisar</span></div>
    ${conclusiones}${cruces}
    <section class="ag-block"><h4>Recomendación por revisión</h4><ul class="ag-revs">${lines}</ul></section>`;
}
