// Agent creator (AGENTES.md, section 5): reads one example file of a new kind of source, proposes the
// ficha of an information agent and tests it on that example with the generic agent.
import path from "node:path";
import { TIPOS } from "../fuentes.mjs";
import { hashKey } from "../llm.mjs";
import { agenteDesdeFicha, EXTENSIONES } from "./generico.mjs";
import { bitacora } from "./simulado.mjs";

const AUDIO_VIDEO = new Set([".mp3", ".m4a", ".ogg", ".opus", ".wav", ".aac", ".amr", ".mp4", ".mov", ".m4v", ".webm", ".avi", ".mkv", ".3gp"]);
const TEXTO = new Set([".csv", ".txt"]);
const MAX_EJEMPLO = 4_000;

export class CreadorInvalido extends Error {}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["descripcion", "instrucciones", "acepta"],
  properties: {
    descripcion: { type: "string" },
    instrucciones: { type: "string" },
    acepta: { type: "array", items: { type: "string", enum: EXTENSIONES } },
  },
};

const SYSTEM = `Eres el creador de agentes de una obra de construcción en Chile. Te muestran un archivo de ejemplo de un tipo de fuente nueva y propones un agente que lea ese tipo de archivo.
Devuelve:
- descripcion: una frase en español simple de qué lee el agente y para qué le sirve a la obra.
- instrucciones: lo que el agente debe buscar en cada archivo de este tipo para decir algo de las partidas, los frentes o las restricciones de la obra (avance, materiales que llegan o faltan, fechas). Escríbelas para cualquier archivo de este tipo, no solo para el ejemplo. Pide no inventar datos.
- acepta: las extensiones en que suele llegar este tipo de archivo.`;

const CONECTORES = new Set(["de", "del", "la", "las", "el", "los", "y", "en", "a"]);

/** "Guía de despacho" → "guia_despacho": lower case, no accents, connectors dropped, words joined by "_". */
export function tipoDesdeNombre(texto) {
  const palabras = String(texto ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter(Boolean);
  const llenas = palabras.filter((w) => !CONECTORES.has(w));
  return (llenas.length ? llenas : palabras).join("_").replace(/^(\d)/, "t_$1").slice(0, 40);
}

/** Checks the person's input before any model call; throws CreadorInvalido with a plain message. */
export function revisarEjemplo({ nombreTipo, archivo }) {
  const escrito = String(nombreTipo ?? "").trim().replace(/\s+/g, " ");
  const nombre = escrito.charAt(0).toUpperCase() + escrito.slice(1);
  if (!nombre) throw new CreadorInvalido("Escribe qué tipo de archivo es, por ejemplo «Guía de despacho».");
  const tipo = tipoDesdeNombre(nombre);
  if (!tipo) throw new CreadorInvalido("El tipo de archivo necesita letras o números.");
  if (TIPOS.includes(tipo)) throw new CreadorInvalido(`Ya hay un agente para «${nombre}». Súbelo en Agregar archivos.`);
  const ext = path.extname(String(archivo ?? "")).toLowerCase();
  if (AUDIO_VIDEO.has(ext)) {
    throw new CreadorInvalido("Audio y video no sirven de ejemplo: ya tienen su agente. Sube un PDF, una imagen, un CSV o un texto.");
  }
  if (!EXTENSIONES.includes(ext)) throw new CreadorInvalido("El ejemplo tiene que ser un PDF, una imagen (.jpg o .png), un CSV o un texto (.txt).");
  return { nombre, tipo, ext };
}

/**
 * crearAgente({ nombreTipo, archivo, ruta?, contenido?, simulado?, obra, ask, now, paso? })
 * → { ficha, prueba: { fuente, observaciones, pasos } }. The ficha is a draft; activating it is the
 * caller's step.
 */
export async function crearAgente({ nombreTipo, archivo, ruta, contenido, simulado = false, obra, ask, now, paso: publicar }) {
  const { nombre, tipo, ext } = revisarEjemplo({ nombreTipo, archivo });
  const { paso, pasos } = bitacora({ paso: publicar });
  const base = path.basename(archivo);
  paso(`Leo el ejemplo ${base} para armar el agente de «${nombre}».`);

  const texto = TEXTO.has(ext) ? Buffer.from(contenido).toString("utf8").slice(0, MAX_EJEMPLO) : null;
  const prompt = `Tipo de fuente nueva: ${nombre}\nArchivo de ejemplo: ${base}\n${texto != null ? `Contenido:\n${texto}` : "El ejemplo va adjunto."}`;
  const propuesta = await ask({
    system: SYSTEM, prompt, images: texto != null ? [] : [ruta], schema: SCHEMA,
    cacheKey: `creador-${hashKey(SYSTEM, prompt, texto != null ? null : Buffer.from(contenido).toString("base64"))}`,
  });

  const acepta = [...new Set([ext, ...(propuesta.acepta ?? []).map((e) => e.toLowerCase()).filter((e) => EXTENSIONES.includes(e))])];
  const ficha = {
    tipo,
    nombre: `Agente ${nombre.charAt(0).toLowerCase()}${nombre.slice(1)}`,
    descripcion: String(propuesta.descripcion ?? "").trim(),
    acepta,
    instrucciones: String(propuesta.instrucciones ?? "").trim(),
    estado: "borrador",
    creado_at: now().toISOString(),
    ...(simulado && { simulado: true }),
    ejemplo: { archivo: base, simulado, observaciones: [] },
  };
  if (!ficha.instrucciones) throw new CreadorInvalido("El creador no devolvió instrucciones para el agente. Prueba con otro ejemplo.");
  paso(`Propuse el ${ficha.nombre}. Lo pruebo con el ejemplo.`);

  const prueba = await agenteDesdeFicha(ficha).procesar(
    { nombre: base, archivo: ruta, contenido, simulado },
    { obra, ask, now, paso },
  );
  ficha.ejemplo.observaciones = prueba.observaciones;
  return { ficha, prueba: { ...prueba, pasos } };
}
