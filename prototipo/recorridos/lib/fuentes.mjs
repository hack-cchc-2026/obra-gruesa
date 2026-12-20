// Information sources beside the walkthrough video: WhatsApp, purchase orders, plans, site photos,
// the Gantt and the day's plan. Everything except the video is simulated. Functions are pure: each
// takes the current payload `{ fuentes, evidencias, planificacion }` and returns a new one.
import fs from "node:fs/promises";
import path from "node:path";

export const TIPOS = ["video", "whatsapp", "orden_compra", "plano", "foto", "gantt", "planificacion"];
const FORMATOS_WHATSAPP = ["texto", "foto", "audio"];

const ETIQUETA = {
  whatsapp: "WhatsApp",
  orden_compra: "Orden de compra",
  plano: "Plano",
  foto: "Foto de obra",
  gantt: "Carta Gantt",
  planificacion: "Planificación del día",
};

export class FuenteInvalida extends Error {}

export const emptyFuentes = () => ({ fuentes: [], evidencias: [], planificacion: null });

/** Guesses the source type from a file name; null when the extension says nothing. */
export function detectTipo(nombre = "") {
  const n = nombre.toLowerCase();
  const ext = path.extname(n);
  if (/planific/.test(n)) return "planificacion";
  if ([".mp4", ".mov", ".m4v", ".webm"].includes(ext)) return "video";
  if ([".xlsx", ".xls", ".csv", ".mpp"].includes(ext)) return "gantt";
  if ([".dwg", ".dxf"].includes(ext)) return "plano";
  if (ext === ".pdf") return /plano|lamina|lámina|^a-\d/.test(n) ? "plano" : "orden_compra";
  if ([".jpg", ".jpeg", ".png", ".heic", ".webp"].includes(ext)) return "foto";
  if ([".txt", ".zip", ".opus", ".ogg", ".m4a"].includes(ext)) return "whatsapp";
  return null;
}

function mergeById(current, added) {
  const ids = new Set(added.map((x) => x.id));
  return [...current.filter((x) => !ids.has(x.id)), ...added];
}

function merge(payload, { fuentes = [], evidencias = [], planificacion }) {
  return {
    fuentes: mergeById(payload.fuentes, fuentes),
    evidencias: mergeById(payload.evidencias, evidencias),
    planificacion: planificacion === undefined ? payload.planificacion : planificacion,
  };
}

/** Adds the whole simulated set (every type except the video). Loading it twice changes nothing. */
export const withEjemplo = (payload, ejemplo) => merge(payload, ejemplo);

/** Lists the walkthrough video as a source. It brings no evidencias: its changes come from the pipeline. */
export function withVideo(payload, walkthrough, now = new Date()) {
  const fuente = {
    id: `video-${walkthrough.id}`,
    tipo: "video",
    formato: null,
    titulo: `Recorrido en video · ${walkthrough.file || walkthrough.label || "sin nombre"}`,
    recibido_at: now.toISOString(),
    autor_id: walkthrough.author_id ?? null,
    archivo: walkthrough.file ?? null,
    ...(walkthrough.media && { media: walkthrough.media }),
    simulado: false,
  };
  return merge(payload, { fuentes: [fuente] });
}

function slug(text) {
  return text.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "archivo";
}

/**
 * Simulated reading of an uploaded file. WhatsApp, the day's plan, the Gantt and a purchase order map
 * to the matching part of the example set; a plan sheet or a loose photo is listed without evidencias.
 * Throws FuenteInvalida when the type is unknown or is the video (it goes through /api/recorridos).
 */
export function withUpload(payload, { tipo, nombre, formato } = {}, { ejemplo, now = new Date() }) {
  const archivo = path.basename(nombre || "archivo");
  const kind = tipo || detectTipo(archivo);
  if (kind === "video") throw new FuenteInvalida("El video se sube como recorrido, no como fuente.");
  if (!TIPOS.includes(kind)) throw new FuenteInvalida(`No reconozco el tipo de "${archivo}". Elige el tipo de fuente.`);
  if (formato != null && (kind !== "whatsapp" || !FORMATOS_WHATSAPP.includes(formato))) {
    throw new FuenteInvalida(`El formato "${formato}" no aplica a ${ETIQUETA[kind] ?? kind}.`);
  }
  const recibido_at = now.toISOString();

  if (kind === "whatsapp") {
    const fuentes = ejemplo.fuentes.filter((f) => f.tipo === "whatsapp").map((f) => ({ ...f, archivo }));
    const ids = new Set(fuentes.map((f) => f.id));
    return merge(payload, { fuentes, evidencias: ejemplo.evidencias.filter((e) => ids.has(e.fuente_id)) });
  }

  const base = ejemplo.fuentes.find((f) => f.tipo === kind && ["planificacion", "gantt", "orden_compra"].includes(kind));
  if (base) {
    const fuente = { ...base, titulo: `${ETIQUETA[kind]} · ${archivo}`, archivo, recibido_at, resumen: `Lectura simulada con el contenido de ejemplo: ${base.resumen}` };
    return merge(payload, {
      fuentes: [fuente],
      evidencias: ejemplo.evidencias.filter((e) => e.fuente_id === base.id),
      planificacion: kind === "planificacion" ? ejemplo.planificacion : undefined,
    });
  }

  const fuente = {
    id: `${kind}-${slug(archivo)}`,
    tipo: kind,
    formato: null,
    titulo: `${ETIQUETA[kind]} · ${archivo}`,
    recibido_at,
    autor_id: "A01",
    archivo,
    resumen: "Archivo recibido. Lectura simulada: todavía no se sacan partidas de este tipo de archivo.",
    simulado: true,
  };
  return merge(payload, { fuentes: [fuente] });
}

/** Reads the example set and checks that every evidencia and the plan point at a listed source. */
export async function loadEjemplo(dir) {
  const { fuentes, evidencias, planificacion } = JSON.parse(await fs.readFile(path.join(dir, "ejemplo.json"), "utf8"));
  const ids = new Set(fuentes.map((f) => f.id));
  for (const e of evidencias) {
    if (!ids.has(e.fuente_id)) throw new Error(`La evidencia ${e.id} apunta a una fuente que no existe: ${e.fuente_id}`);
  }
  if (planificacion && !ids.has(planificacion.fuente_id)) throw new Error(`La planificación apunta a una fuente que no existe: ${planificacion.fuente_id}`);
  return { fuentes, evidencias, planificacion };
}
