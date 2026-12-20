// The common language every information agent speaks to the orchestrator (AGENTES.md, section 1).

export const DICE = ["avance", "terminado", "sin_cambio", "retroceso", "no_iniciado", "bloqueado", "informa"];
export const EVIDENCIA = ["cuadro", "foto", "audio", "texto", "documento", "fila"];

const ID_FIELDS = ["item_id", "front_id", "constraint_id"];
const texto = (v) => typeof v === "string" && v.trim() !== "";
const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d{1,3})?(?:Z|[+-](\d{2}):(\d{2}))$/;

// A real calendar date and time with a real zone: Date.parse alone accepts 30 February and +99:99.
function isIsoInstant(s) {
  const m = typeof s === "string" && ISO.exec(s);
  if (!m) return false;
  const [, y, mo, d, h, mi, se, , oh = 0, om = 0] = m.map((v) => (v === undefined ? undefined : Number(v)));
  const day = new Date(Date.UTC(y, mo - 1, d));
  const realDay = day.getUTCFullYear() === y && day.getUTCMonth() === mo - 1 && day.getUTCDate() === d;
  // Real offsets run from -12:00 to +14:00; 23:59 is the ISO ceiling, so cap at 14 hours.
  return realDay && h < 24 && mi < 60 && se < 60 && oh <= 14 && om < 60 && !(oh === 14 && om > 0);
}

/** validarObservacion(o) → list of problems in Spanish; empty when the observation is valid. */
export function validarObservacion(o) {
  if (!o || typeof o !== "object") return ["no es un objeto"];
  const problems = [];
  if (typeof o.id !== "string" || !o.id.startsWith(`obs-${o.agente}-`) || !o.id.slice(`obs-${o.agente}-`.length).trim()) problems.push("id debe empezar con obs-<agente>- y seguir con texto");
  if (typeof o.agente !== "string" || !/^[a-z][a-z0-9_]*$/.test(o.agente)) problems.push("agente inválido");
  if (!texto(o.fuente_id)) problems.push("falta fuente_id");
  for (const f of ID_FIELDS) {
    if (o[f] != null && !texto(o[f])) problems.push(`${f} debe ser un texto no vacío o null`);
  }
  if (!ID_FIELDS.some((f) => texto(o[f]))) problems.push("falta item_id, front_id o constraint_id");
  if (!DICE.includes(o.dice)) problems.push(`dice debe ser uno de: ${DICE.join(", ")}`);
  if (o.avance_pct != null && !(Number.isFinite(o.avance_pct) && o.avance_pct >= 0 && o.avance_pct <= 100)) problems.push("avance_pct fuera de 0..100");
  if (typeof o.texto !== "string") problems.push("falta texto");
  if (!o.evidencia || !EVIDENCIA.includes(o.evidencia.tipo)) problems.push(`evidencia.tipo debe ser uno de: ${EVIDENCIA.join(", ")}`);
  if (!(Number.isFinite(o.confianza) && o.confianza >= 0 && o.confianza <= 1)) problems.push("confianza fuera de 0..1");
  if (!isIsoInstant(o.recibido_at)) problems.push("recibido_at debe ser una fecha ISO real con zona, como 2026-12-21T10:00:00Z");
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
