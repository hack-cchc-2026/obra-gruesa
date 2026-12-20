// Shared pieces of the simulated document agents: the example set they read and the live step log.
import { readFile } from "node:fs/promises";
import path from "node:path";

const EJEMPLO_URL = new URL("../../data/fixtures/fuentes/ejemplo.json", import.meta.url);
let ejemploCache;

/** The example set of FUENTES.md, read once. */
export async function ejemplo() {
  ejemploCache ??= readFile(EJEMPLO_URL, "utf8").then(JSON.parse);
  return ejemploCache;
}

/** Wraps ctx.paso() so every published step is also kept for the history (AGENTES.md §2). */
export function bitacora(ctx) {
  const pasos = [];
  return {
    pasos,
    paso(texto) {
      pasos.push({ texto });
      ctx.paso?.(texto);
    },
  };
}

/** First name of a person of obra.json, or a fallback a person can read. */
export function nombrePila(obra, actorId) {
  const actor = obra?.actors?.find((a) => a.id === actorId);
  return actor ? actor.name.split(" ")[0] : "alguien del equipo";
}

/**
 * The source an upload becomes. The example run keeps the example source as it is; a real upload is
 * read as the example content (simulated) under the uploaded file name and the upload time.
 */
export function fuenteSubida(base, entrada, ctx, etiqueta) {
  if (entrada.ejemplo) return base;
  const archivo = path.basename(entrada.nombre || base.archivo || "archivo");
  return {
    ...base,
    id: idSubida(base.tipo, archivo, ctx),
    titulo: `${etiqueta} · ${archivo}`,
    archivo,
    recibido_at: ctx.now().toISOString(),
    resumen: `Lectura simulada con el contenido de ejemplo: ${base.resumen}`,
    simulado: true,
  };
}

/** Builds an observation that informs context without saying progress (dice: "informa"). */
export function informa(agente, fuente, { sufijo, item_id = null, front_id = null, constraint_id = null, texto, tipo = "documento", confianza = 0.9 }) {
  return {
    id: `obs-${agente}-${fuente.id}-${sufijo}`,
    agente,
    fuente_id: fuente.id,
    item_id,
    front_id,
    constraint_id,
    dice: "informa",
    avance_pct: null,
    texto,
    evidencia: { tipo, ref: null, cita: fuente.archivo ?? null },
    confianza,
    recibido_at: fuente.recibido_at,
    simulado: fuente.simulado !== false,
  };
}

let subidas = 0;
/**
 * A fresh source id for each upload, so two files (or the same file twice) never share a source or
 * its observations. The example run keeps the example ids; this is only for real uploads.
 */
export function idSubida(tipo, archivo, ctx) {
  subidas += 1;
  return `${tipo}-${slug(archivo)}-${ctx.now().getTime().toString(36)}${subidas.toString(36)}`;
}

export function slug(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "archivo";
}

/** "1 observación sobre P03", "2 observaciones sobre P01, P04" or "sin partida", for the steps. */
export function contar(observaciones) {
  if (!observaciones.length) return "sin partida";
  const sobre = [...new Set(observaciones.map((o) => o.item_id ?? o.front_id ?? o.constraint_id))].join(", ");
  return `${observaciones.length} ${observaciones.length === 1 ? "observación" : "observaciones"} sobre ${sobre}`;
}
