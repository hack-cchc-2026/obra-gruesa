// The orchestrator (AGENTES.md, section 3). It receives each agent's delivery, works out which review
// cards the new observations touch, and asks the model to reason only those cards. The answer is
// checked in code; a card the model fails, or every card when there is no model, gets the rules of
// lib/recomendar.mjs. Each revisión says where its reasoning came from: modelo, cache or reglas.
import { calls, hashKey } from "./llm.mjs";
import { evidenceSignal, planningComments, recommend } from "./recomendar.mjs";

// Furnished bedrooms only count as the state of their frente: no card and no observation of theirs.
const BEDROOM_FRONTS = new Set(["F06", "F07", "F08"]);
const REVIEW_VERDICTS = new Set(["avance", "retroceso", "fuera_de_programa"]);
const REVIEW_RANK = { fuera_de_programa: 0, avance: 0, retroceso: 1, sin_cambio: 2 };
const OPCIONES = ["aceptar", "rechazar", "por_revisar"];
const CASOS = ["con_avance", "sin_informacion", "sin_avance", "fuera_de_plan", "otro"];
const VIDEO_DICE = { retroceso: "retroceso", sin_cambio: "sin_cambio" };

/** fuentesDe(result) → what an agent read: its `fuentes`, or its `fuente` plus its `mensajes` (WhatsApp). */
export const fuentesDe = (result) => result.fuentes ?? [result.fuente, ...(result.mensajes ?? [])].filter(Boolean);

/** observacionesDeVideo(changes, walkthrough) → observations of the video agent, one per change it saw. */
export function observacionesDeVideo(changes = [], walkthrough = {}) {
  return changes
    .filter((c) => c.verdict !== "no_visto" && !BEDROOM_FRONTS.has(c.front_id))
    .map((c) => {
      const done = ["terminado", "cumplida"].includes(c.to);
      return {
        id: `obs-video-${walkthrough.id}-${c.id}`,
        agente: "video",
        fuente_id: `video-${walkthrough.id}`,
        item_id: c.item_id ?? null,
        front_id: c.front_id ?? null,
        constraint_id: c.constraint_id ?? null,
        dice: VIDEO_DICE[c.verdict] ?? (done ? "terminado" : "avance"),
        avance_pct: done && !VIDEO_DICE[c.verdict] ? 100 : null,
        texto: c.observed_after || c.observed_before || "",
        evidencia: { tipo: "cuadro", ref: c.after ? `${c.after.walkthrough_id}/${c.after.frame}` : null, cita: c.observed_after ?? null },
        confianza: c.confidence ?? 0,
        recibido_at: walkthrough.recibido_at ?? `${walkthrough.date ?? "1970-01-01"}T12:00:00Z`,
        simulado: false,
        change_id: c.id,
      };
    });
}

const reportsProgress = (o) => o.agente !== "video" && o.item_id && o.dice !== "informa";

/** evidenciasDe(observaciones, fuentes) → the /api/fuentes evidencias, with the fuente fields recommend() names. */
export function evidenciasDe(observaciones, fuentes = []) {
  const byId = new Map(fuentes.map((f) => [f.id, f]));
  return observaciones.filter(reportsProgress).map((o) => {
    const f = byId.get(o.fuente_id);
    return {
      id: o.id, fuente_id: o.fuente_id, item_id: o.item_id, dice: o.dice, avance_pct: o.avance_pct, texto: o.texto,
      ...(o.faltan_marcaciones && { faltan_marcaciones: true }),
      media: o.evidencia?.tipo === "foto" ? o.evidencia.ref : null, confianza: o.confianza,
      tipo: f?.tipo ?? o.agente, formato: f?.formato ?? null, titulo: f?.titulo ?? null,
    };
  });
}

/**
 * tarjetas({ changes, planItems, observaciones, obra }) → the cards the OT reviews, in review order:
 * progress and unplanned work, setbacks, then "sin cambio" where the program expected progress; then
 * partidas only the other sources report.
 */
export function tarjetas({ changes = [], planItems = [], observaciones = [], obra }) {
  const overdue = new Set(planItems.filter((i) => i.mark === "no_cumplido").flatMap((i) => i.evidence_change_ids || []));
  const visible = changes.filter((c) => !BEDROOM_FRONTS.has(c.front_id));
  const fromVideo = visible
    .filter((c) => REVIEW_VERDICTS.has(c.verdict) || (c.verdict === "sin_cambio" && overdue.has(c.id)))
    .sort((a, b) => REVIEW_RANK[a.verdict] - REVIEW_RANK[b.verdict] || (a.after?.frame_t ?? Infinity) - (b.after?.frame_t ?? Infinity));
  const covered = new Set(fromVideo.filter((c) => c.kind === "partida").map((c) => c.item_id));
  const reports = observaciones.filter(reportsProgress);
  const extra = [...new Set(reports.map((o) => o.item_id))].filter((id) => !covered.has(id)).map((id) =>
    visible.find((c) => c.kind === "partida" && c.item_id === id && c.verdict !== "no_visto") ?? { id: `fuentes-${id}`, kind: "partida", source: "fuentes", item_id: id, constraint_id: null, front_id: obra.items.find((i) => i.id === id)?.front_id ?? null });
  return [...fromVideo, ...extra].map((c) => ({
    id: c.id,
    kind: c.kind,
    item_id: c.item_id ?? null,
    constraint_id: c.constraint_id ?? null,
    front_id: c.front_id ?? null,
    change: c.source === "fuentes" ? null : c,
    titulo: tituloDe(c, obra),
  }));
}

function tituloDe(c, obra) {
  if (c.constraint_id) return obra.constraints.find((r) => r.id === c.constraint_id)?.description ?? "Restricción";
  if (c.item_id) return obra.items.find((i) => i.id === c.item_id)?.name ?? "Partida";
  const frente = obra.fronts.find((f) => f.id === c.front_id)?.name;
  return frente ? `Trabajo fuera de programa en ${frente}` : "Trabajo fuera de programa";
}

/** The observations a card rests on: the video's own for its change, plus the reports on its partida. */
export function observacionesDe(card, observaciones) {
  return observaciones.filter((o) =>
    (card.change && o.change_id === card.change.id)
    || (o.agente !== "video" && (card.constraint_id ? o.constraint_id === card.constraint_id : card.item_id && o.item_id === card.item_id && !o.constraint_id)));
}

const COMENTARIO = {
  con_avance: (meta) => `Planificada para hoy y con avance${meta ? `: ${meta}` : "."}`,
  sin_informacion: (meta) => `Planificada para hoy y ninguna fuente informa${meta ? `: ${meta}` : "."}`,
  sin_avance: (meta) => `Planificada para hoy y sin avance${meta ? `: ${meta}` : "."}`,
  fuera_de_plan: () => "Avanzó sin estar en la planificación del día.",
};

/** porReglas(card, { observaciones, fuentes, changes, planificacion }) → revisión from lib/recomendar.mjs. */
export function porReglas(card, { observaciones, fuentes, changes, planificacion }) {
  const mine = observacionesDe(card, observaciones);
  const evs = card.kind === "partida" ? evidenciasDe(mine, fuentes) : [];
  const rec = recommend(card.change, evs);
  const cited = mine.filter((o) => o.agente === "video" || rec.fuente_ids.includes(o.fuente_id));
  const comentarios = card.kind === "partida"
    ? planningComments(planificacion, changes, evidenciasDe(observaciones, fuentes))
      .filter((p) => p.item_id === card.item_id)
      .map((p) => ({ caso: p.caso, texto: COMENTARIO[p.caso](p.meta) }))
    : [];
  return {
    ...revisionBase(card, observaciones),
    recomendacion: { opcion: rec.opcion, motivo: rec.motivo, observacion_ids: cited.map((o) => o.id), fuente_ids: rec.fuente_ids },
    comentarios,
    razonamiento: "reglas",
  };
}

const SIGNAL_STATE = { terminado: "terminado", avance: "en_curso" };

function revisionBase(card, observaciones) {
  const c = card.change;
  const top = c ? null : observacionesDe(card, observaciones).filter(reportsProgress).sort((a, b) => b.confianza - a.confianza)[0];
  const a = c ? c.to : top && SIGNAL_STATE[evidenceSignal(top)];
  return {
    id: card.id,
    item_id: card.item_id,
    constraint_id: card.constraint_id,
    front_id: card.front_id,
    change_id: c?.id ?? null,
    titulo: card.titulo,
    cambio: a ? { de: c?.from ?? null, a } : null,
    ...(a === "en_curso" && top?.avance_pct != null && { avance_pct: top.avance_pct }),
  };
}

export const SYSTEM = `Eres el orquestador de una obra de construcción en Chile. Varios agentes de información (video del recorrido, WhatsApp, fotos, órdenes de compra, planos, carta Gantt y la planificación del día) entregan observaciones. Tu trabajo es revisar cada tarjeta que te pasan y recomendarle a la oficina técnica qué hacer con el cambio: aceptar, rechazar o dejar por revisar.

Reglas:
- No inventes datos. Usa solo las observaciones, la partida, la planificación y las decisiones que vienen en la entrada.
- Cita siempre las observaciones en que te apoyas, por su id exacto, en observacion_ids. Nunca cites un id que no esté en la entrada.
- Si la información no alcanza o las fuentes se contradicen sin una foto o un cuadro que lo resuelva, recomienda "por_revisar".
- Un problema informado con foto pesa más que un avance visto de lejos. Un audio confuso o un mensaje con confianza baja no basta para aceptar.
- El motivo es una o dos frases en español simple, para el jefe de obra, sin códigos internos (no escribas ids como P03 u obs-…). Nombra las fuentes por quién las mandó o qué son (el video, el WhatsApp de Jorge, la foto de obra).
- comentarios: cómo queda la tarjeta frente a la planificación del día (con_avance, sin_informacion, sin_avance, fuera_de_plan u otro). Lista vacía si la partida no está planificada y no hay nada que decir.
- cruces: solo cuando dos o más observaciones de fuentes distintas coinciden o se contradicen de un modo que la oficina técnica debe saber. Cada cruce cita al menos dos observaciones.
- conclusiones: hasta tres frases cortas sobre el día, solo con lo que muestran las tarjetas que recibiste.
- Devuelve una revisión por cada tarjeta de la entrada, con su mismo id y su mismo item_id (null si la tarjeta no trae).`;

const NULLABLE_STRING = { type: ["string", "null"] };
export const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["revisiones", "cruces", "conclusiones"],
  properties: {
    revisiones: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "item_id", "titulo", "cambio", "recomendacion", "comentarios"],
        properties: {
          id: { type: "string" },
          item_id: NULLABLE_STRING,
          titulo: { type: "string" },
          cambio: {
            anyOf: [
              { type: "null" },
              { type: "object", additionalProperties: false, required: ["de", "a"], properties: { de: NULLABLE_STRING, a: { type: "string" } } },
            ],
          },
          recomendacion: {
            type: "object",
            additionalProperties: false,
            required: ["opcion", "motivo", "observacion_ids"],
            properties: {
              opcion: { type: "string", enum: OPCIONES },
              motivo: { type: "string" },
              observacion_ids: { type: "array", items: { type: "string" } },
            },
          },
          comentarios: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["caso", "texto"],
              properties: { caso: { type: "string", enum: CASOS }, texto: { type: "string" } },
            },
          },
        },
      },
    },
    cruces: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["texto", "observacion_ids"],
        properties: { texto: { type: "string" }, observacion_ids: { type: "array", items: { type: "string" } } },
      },
    },
    conclusiones: { type: "array", items: { type: "string" } },
  },
};

/** The model's input for some cards. Deterministic, so the same situation hits the same cache entry. */
export function entradaModelo(cards, { observaciones, fuentes, obra, planificacion, planItems = [], decisiones }) {
  const fuente = new Map(fuentes.map((f) => [f.id, f]));
  const partida = (id) => {
    const i = obra.items.find((x) => x.id === id);
    return i && { id: i.id, nombre: i.name, especialidad: i.specialty, inicio: i.start, fin: i.end, depende_de: i.depends_on, avance_informado_pct: i.reported_progress };
  };
  return {
    hoy: obra.today,
    tarjetas: cards.map((card) => {
      const c = card.change;
      const restriccion = card.constraint_id && obra.constraints.find((r) => r.id === card.constraint_id);
      return {
        id: card.id,
        item_id: card.item_id,
        tipo: card.kind,
        titulo: card.titulo,
        partida: card.item_id ? partida(card.item_id) : null,
        restriccion: restriccion ? { id: restriccion.id, descripcion: restriccion.description, necesaria_para: restriccion.needed_by, estado: restriccion.status } : null,
        frente: obra.fronts.find((f) => f.id === card.front_id)?.name ?? null,
        cambio_en_video: c ? { de: c.from ?? null, a: c.to ?? null, veredicto: c.verdict, confianza: c.confidence ?? null } : null,
        programa: planItems.find((p) => p.id === card.item_id)?.mark ?? null,
        meta_del_dia: planificacion?.items?.find((p) => p.item_id === card.item_id)?.meta ?? null,
        observaciones: observacionesDe(card, observaciones).map((o) => ({
          id: o.id,
          agente: o.agente,
          fuente: fuente.get(o.fuente_id)?.titulo ?? o.agente,
          dice: o.dice,
          avance_pct: o.avance_pct,
          texto: o.texto,
          evidencia: { tipo: o.evidencia?.tipo ?? null, cita: o.evidencia?.cita ?? null },
          confianza: o.confianza,
        })),
      };
    }),
    decisiones_ot: decisiones ?? null,
  };
}

/**
 * validarRespuesta(answer, cards, observaciones, obra) → { revisiones: Map(card id → revisión), cruces, conclusiones }
 * Drops every revisión whose card was not asked, whose partida is not in the program, or that cites an
 * observation that does not exist; drops every cruce that cites one.
 */
export function validarRespuesta(answer, cards, observaciones, obra) {
  const known = new Set(observaciones.map((o) => o.id));
  const items = new Set(obra.items.map((i) => i.id));
  const asked = new Map(cards.map((c) => [c.id, c]));
  const cites = (ids) => Array.isArray(ids) && ids.length > 0 && ids.every((id) => known.has(id));
  const revisiones = new Map();
  for (const r of Array.isArray(answer?.revisiones) ? answer.revisiones : []) {
    const card = asked.get(r?.id);
    if (!card || revisiones.has(card.id)) continue;
    if (r.item_id && !items.has(r.item_id)) continue;
    if ((r.item_id ?? null) !== card.item_id) continue;
    const rec = r.recomendacion;
    if (!OPCIONES.includes(rec?.opcion) || typeof rec.motivo !== "string" || !rec.motivo.trim() || !cites(rec.observacion_ids)) continue;
    const comentarios = (Array.isArray(r.comentarios) ? r.comentarios : []).filter((c) => CASOS.includes(c?.caso) && typeof c.texto === "string");
    const cited = observaciones.filter((o) => rec.observacion_ids.includes(o.id));
    const base = revisionBase(card, observaciones);
    revisiones.set(card.id, {
      ...base,
      cambio: r.cambio && typeof r.cambio.a === "string" ? { de: r.cambio.de ?? null, a: r.cambio.a } : base.cambio,
      recomendacion: { opcion: rec.opcion, motivo: rec.motivo.trim(), observacion_ids: rec.observacion_ids, fuente_ids: [...new Set(cited.filter((o) => o.agente !== "video").map((o) => o.fuente_id))] },
      comentarios,
    });
  }
  const cruces = (Array.isArray(answer?.cruces) ? answer.cruces : [])
    .filter((x) => typeof x?.texto === "string" && cites(x.observacion_ids) && x.observacion_ids.length >= 2)
    .map((x) => ({ texto: x.texto, observacion_ids: x.observacion_ids }));
  const conclusiones = (Array.isArray(answer?.conclusiones) ? answer.conclusiones : []).filter((t) => typeof t === "string" && t.trim()).slice(0, 3);
  return { revisiones, cruces, conclusiones };
}

/**
 * createOrquestador({ obra, ask, eventos, contexto })
 * eventos: lib/estado-agentes.mjs (orquestador(), and emit for revisiones.actualizadas through `emit`).
 * contexto(): { planItems, decisiones } from the walkthrough and the OT, read at each delivery.
 * onEntrega({ agente, fuente?, fuentes?, mensajes?, observaciones, cambios?, planificacion? }) runs one delivery at
 * a time, in arrival order, and resolves with the vigentes.
 */
export function createOrquestador({ obra, ask, eventos, emit, contexto = () => ({}) }) {
  let state = emptyState();

  function emptyState() {
    return { queue: Promise.resolve(), pendientes: 0, observaciones: [], fuentes: [], changes: [], planificacion: null, revisiones: [], cruces: [], conclusiones: [], razonamiento: null };
  }

  const vigentes = () => ({ revisiones: state.revisiones, cruces: state.cruces, conclusiones: state.conclusiones, razonamiento: state.razonamiento, pendientes: state.pendientes });

  async function reason(entrega, session, publicar) {
    if (session !== state) return vigentes();
    const tipo = entrega.agente;
    const nuevas = entrega.observaciones ?? [];
    const fuentes = fuentesDe(entrega);
    const ids = new Set(fuentes.map((f) => f.id));
    state.fuentes = [...state.fuentes.filter((f) => !ids.has(f.id)), ...fuentes];
    const newIds = new Set(nuevas.map((o) => o.id));
    state.observaciones = [
      ...state.observaciones.filter((o) => !newIds.has(o.id) && !(tipo === "video" && o.agente === "video")),
      ...nuevas,
    ];
    if (entrega.cambios) state.changes = entrega.cambios;
    if (entrega.planificacion !== undefined) state.planificacion = entrega.planificacion;
    if (entrega.quitar) {
      state.observaciones = state.observaciones.filter((o) => o.agente === "video");
      state.fuentes = state.fuentes.filter((f) => f.tipo === "video");
      state.planificacion = null;
      state.cruces = [];
      state.conclusiones = [];
      state.razonamiento = null;
    }

    const { planItems = [], decisiones = null } = { ...contexto(), ...entrega.contexto };
    const cards = tarjetas({ changes: state.changes, planItems, observaciones: state.observaciones, obra });
    const planned = new Set(entrega.planificacion?.items?.map((p) => p.item_id) ?? []);
    const done = new Set(state.revisiones.map((r) => r.id));
    const touched = cards.filter((card) =>
      tipo === "video" || entrega.quitar || !done.has(card.id) || planned.has(card.item_id)
      || observacionesDe(card, nuevas).length > 0);

    if (!touched.length) {
      eventos.orquestador(`${nombreDe(tipo)}: nada nuevo que revisar.`, [...newIds]);
      state.revisiones = cards.map((c) => state.revisiones.find((r) => r.id === c.id)).filter(Boolean);
      return publicar(vigentes());
    }
    eventos.orquestador(`Reviso ${touched.length === 1 ? "1 tarjeta" : `${touched.length} tarjetas`} con lo nuevo de ${nombreDe(tipo)}.`, [...newIds]);

    const rules = { observaciones: state.observaciones, fuentes: state.fuentes, changes: state.changes, planificacion: state.planificacion };
    const input = entradaModelo(touched, { ...rules, obra, planItems, decisiones });
    const cacheKey = `orquestador-${hashKey(SYSTEM, SCHEMA, input)}`;
    let checked = null;
    let source = "reglas";
    try {
      const answer = await ask({ system: SYSTEM, prompt: JSON.stringify(input, null, 2), schema: SCHEMA, cacheKey });
      if (session !== state) return vigentes();
      source = calls.findLast((c) => c.cacheKey === cacheKey)?.path === "cache" ? "cache" : "modelo";
      checked = validarRespuesta(answer, touched, state.observaciones, obra);
    } catch (e) {
      if (session !== state) return vigentes();
      console.error(`[orquestador] ${e.message}`);
      eventos.orquestador(`Sin modelo (${e.message}). Uso las reglas.`, []);
    }

    const reasoned = new Map(touched.map((card) => {
      const r = checked?.revisiones.get(card.id);
      return [card.id, r ? { ...r, razonamiento: source } : porReglas(card, rules)];
    }));
    const fallbacks = [...reasoned.values()].filter((r) => r.razonamiento === "reglas").length;
    if (checked && fallbacks) eventos.orquestador(`${fallbacks === 1 ? "1 revisión no validó" : `${fallbacks} revisiones no validaron`}; uso las reglas en ${fallbacks === 1 ? "ella" : "ellas"}.`, []);

    state.revisiones = cards.map((c) => reasoned.get(c.id) ?? state.revisiones.find((r) => r.id === c.id) ?? porReglas(c, rules));
    if (checked) {
      const touchedObs = new Set(touched.flatMap((c) => observacionesDe(c, state.observaciones).map((o) => o.id)));
      const live = new Set(state.observaciones.map((o) => o.id));
      state.cruces = [
        ...state.cruces.filter((x) => x.observacion_ids.every((id) => live.has(id) && !touchedObs.has(id))),
        ...checked.cruces,
      ];
      if (checked.conclusiones.length) state.conclusiones = checked.conclusiones;
    }
    state.razonamiento = fallbacks === touched.length ? "reglas" : source;
    eventos.orquestador(`Listo: ${resumen(state.revisiones)}.`, []);
    return publicar(vigentes());
  }

  function publish(out) {
    emit("revisiones.actualizadas", out);
    return out;
  }

  return {
    onEntrega(entrega, publicar = publish) {
      const session = state;
      session.pendientes += 1;
      const run = session.queue.then(() => reason(entrega, session, publicar)).finally(() => { session.pendientes -= 1; });
      session.queue = run.catch(() => {});
      return run;
    },
    /** Forgets every source except the video and reviews the remaining cards again. */
    quitarFuentes(publicar) {
      return this.onEntrega({ agente: "fuentes", quitar: true, observaciones: [] }, publicar);
    },
    vigentes,
    observaciones: () => state.observaciones,
    snapshot() {
      const { queue, pendientes, ...snapshot } = state;
      return snapshot;
    },
    async esperarEntregas() {
      while (state.pendientes) await state.queue;
    },
    sinRecorrido() {
      const inputs = {
        fuentes: state.fuentes.filter((f) => f.tipo !== "video"),
        observaciones: state.observaciones.filter((o) => o.agente !== "video"),
        planificacion: state.planificacion,
        changes: [],
      };
      const revisiones = tarjetas({ observaciones: inputs.observaciones, obra }).map((card) => porReglas(card, inputs));
      return {
        ...inputs,
        revisiones,
        razonamiento: revisiones.length ? "reglas" : null,
      };
    },
    restore(snapshot) {
      state = { ...emptyState(), ...snapshot };
    },
    reiniciar() {
      state = emptyState();
    },
  };
}

const NOMBRES = { fuentes: "las fuentes quitadas", video: "el video", whatsapp: "WhatsApp", foto: "las fotos", orden_compra: "las órdenes de compra", plano: "los planos", gantt: "la carta Gantt", planificacion: "la planificación del día" };
const nombreDe = (tipo) => NOMBRES[tipo] ?? `el agente ${tipo.replaceAll("_", " ")}`;

function resumen(revisiones) {
  const n = (op) => revisiones.filter((r) => r.recomendacion.opcion === op).length;
  return `${revisiones.length} revisiones: ${n("aceptar")} aceptar, ${n("rechazar")} rechazar, ${n("por_revisar")} por revisar`;
}
