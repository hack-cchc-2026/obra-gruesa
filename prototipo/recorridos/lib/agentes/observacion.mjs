// The common language every information agent speaks to the orchestrator (AGENTES.md, section 1).

export const DICE = ["avance", "terminado", "sin_cambio", "retroceso", "no_iniciado", "bloqueado", "informa"];
export const EVIDENCIA = ["cuadro", "foto", "audio", "texto", "documento", "fila"];

/** validarObservacion(o) → list of problems in Spanish; empty when the observation is valid. */
export function validarObservacion(o) {
  if (!o || typeof o !== "object") return ["no es un objeto"];
  const problems = [];
  if (typeof o.id !== "string" || !o.id.startsWith(`obs-${o.agente}-`)) problems.push("id debe empezar con obs-<agente>-");
  if (typeof o.agente !== "string" || !/^[a-z][a-z0-9_]*$/.test(o.agente)) problems.push("agente inválido");
  if (typeof o.fuente_id !== "string" || !o.fuente_id) problems.push("falta fuente_id");
  if (!o.item_id && !o.front_id && !o.constraint_id) problems.push("falta item_id, front_id o constraint_id");
  if (!DICE.includes(o.dice)) problems.push(`dice debe ser uno de: ${DICE.join(", ")}`);
  if (o.avance_pct != null && !(Number.isFinite(o.avance_pct) && o.avance_pct >= 0 && o.avance_pct <= 100)) problems.push("avance_pct fuera de 0..100");
  if (typeof o.texto !== "string") problems.push("falta texto");
  if (!o.evidencia || !EVIDENCIA.includes(o.evidencia.tipo)) problems.push(`evidencia.tipo debe ser uno de: ${EVIDENCIA.join(", ")}`);
  if (!(Number.isFinite(o.confianza) && o.confianza >= 0 && o.confianza <= 1)) problems.push("confianza fuera de 0..1");
  if (typeof o.recibido_at !== "string" || Number.isNaN(Date.parse(o.recibido_at))) problems.push("recibido_at no es una fecha ISO");
  if (typeof o.simulado !== "boolean") problems.push("simulado debe ser true o false");
  return problems;
}

/** desdeEvidencia(e, fuente) → observación: translates a FUENTES.md evidencia into the common language. */
export function desdeEvidencia(e, fuente) {
  const tipo = e.media ? "foto" : fuente?.formato === "audio" ? "audio" : fuente?.tipo === "whatsapp" ? "texto" : "documento";
  return {
    id: `obs-${fuente.tipo}-${e.id}`,
    agente: fuente.tipo,
    fuente_id: e.fuente_id,
    item_id: e.item_id ?? null,
    front_id: e.front_id ?? null,
    constraint_id: e.constraint_id ?? null,
    dice: e.dice,
    avance_pct: e.avance_pct ?? null,
    texto: e.texto ?? "",
    evidencia: { tipo, ref: e.media ?? null, cita: fuente?.transcripcion ?? null },
    confianza: e.confianza ?? 0,
    recibido_at: fuente.recibido_at,
    simulado: fuente.simulado !== false,
  };
}
