// Generic information agent: runs a ficha of the agent creator (AGENTES.md, section 5) like any agent
// of section 2. The model reads the file with the ficha's instructions; code builds the observations.
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FuenteInvalida } from "../fuentes.mjs";
import { hashKey } from "../llm.mjs";
import { DICE, validarObservacion } from "./observacion.mjs";
import { bitacora, contar } from "./simulado.mjs";

export const DIR_FICHAS = fileURLToPath(new URL("../../data/agentes/", import.meta.url));
const DIR_EJEMPLOS = fileURLToPath(new URL("../../data/fixtures/agentes/", import.meta.url));
export const EXTENSIONES = [".pdf", ".jpg", ".jpeg", ".png", ".csv", ".txt"];
const TEXTO = new Set([".csv", ".txt"]);
const IMAGEN = new Set([".jpg", ".jpeg", ".png"]);
// Keeps one prompt well under the model's context and the CLI's argument limits.
const MAX_TEXTO = 20_000;

const nullable = (type) => ({ anyOf: [{ type }, { type: "null" }] });
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["resumen", "observaciones"],
  properties: {
    resumen: { type: "string" },
    observaciones: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["item_id", "front_id", "constraint_id", "dice", "avance_pct", "texto", "cita", "confianza"],
        properties: {
          item_id: nullable("string"),
          front_id: nullable("string"),
          constraint_id: nullable("string"),
          dice: { type: "string", enum: DICE },
          avance_pct: nullable("number"),
          texto: { type: "string" },
          cita: nullable("string"),
          confianza: { type: "number" },
        },
      },
    },
  },
};

const SYSTEM = `Eres un agente de información de una obra de construcción en Chile. Lees un archivo que llegó de la obra y sacas observaciones para el orquestador.
Reglas:
- Usa solo lo que dice el archivo. No inventes datos, cantidades ni fechas.
- Cada observación apunta a una partida (item_id), un frente (front_id) o una restricción (constraint_id) de la lista de la obra. Usa solo esos ids. Si el archivo no toca ninguno, no hay observación.
- dice: avance, terminado, sin_cambio, retroceso, no_iniciado o bloqueado cuando el archivo dice algo del avance; informa cuando solo da contexto (un despacho, un documento nuevo).
- texto: una frase corta en español simple. Nombra las partidas, frentes y restricciones por su nombre, nunca por su id (P02, F03, R01). cita: el trozo del archivo que lo respalda, o null.
- confianza de 0 a 1: baja si el archivo es ambiguo.
- resumen: una frase de qué es el archivo.`;

/** The obra lists the model may point at, one per line. */
function contextoObra(obra) {
  const items = (obra.items ?? []).map((i) => `${i.id}: ${i.name} (${i.start} a ${i.end})`);
  const fronts = (obra.fronts ?? []).map((f) => `${f.id}: ${f.name}`);
  const constraints = (obra.constraints ?? []).map((c) => `${c.id}: ${c.description} (partida ${c.item_id}, ${c.status})`);
  return `Partidas:\n${items.join("\n")}\n\nFrentes:\n${fronts.join("\n")}\n\nRestricciones:\n${constraints.join("\n")}`;
}

const sha = (buf) => createHash("sha256").update(buf).digest("hex");

let simulados;
/** True when the file is one of the simulated demo examples of data/fixtures/agentes/. */
export async function esEjemploSimulado(contenido) {
  simulados ??= fs.readdir(DIR_EJEMPLOS).then(
    (files) => Promise.all(files.filter((f) => !f.startsWith(".")).map(async (f) => sha(await fs.readFile(path.join(DIR_EJEMPLOS, f))))),
    (e) => { if (e.code === "ENOENT") return []; throw e; },
  ).then((hashes) => new Set(hashes));
  return (await simulados).has(sha(contenido));
}
const etiquetaDe = (nombre) => {
  const sin = nombre.replace(/^Agente\s+/i, "");
  return sin.charAt(0).toUpperCase() + sin.slice(1);
};

/** Reads the uploaded file as the model needs it: text in the prompt, or a file path for images and PDF. */
async function leerEntrada(entrada) {
  const archivo = path.basename(entrada.nombre || entrada.archivo || "archivo");
  const ext = path.extname(archivo).toLowerCase();
  const contenido = entrada.contenido != null ? Buffer.from(entrada.contenido) : entrada.archivo ? await fs.readFile(entrada.archivo) : null;
  if (!contenido?.length) throw new FuenteInvalida(`El archivo ${archivo} llegó vacío.`);
  return { archivo, ext, contenido, texto: TEXTO.has(ext) ? contenido.toString("utf8").slice(0, MAX_TEXTO) : null };
}

async function withAttachment(ext, contenido, read) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "recorridos-fuente-"));
  try {
    const file = path.join(dir, `adjunto${ext}`);
    await fs.writeFile(file, contenido);
    return await read(file);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

/** agenteDesdeFicha(ficha) → { agente, procesar }, the same interface as a module of lib/agentes/. */
export function agenteDesdeFicha(ficha) {
  const agente = {
    tipo: ficha.tipo,
    nombre: ficha.nombre,
    descripcion: ficha.descripcion,
    acepta: ficha.acepta,
    usa_modelo: true,
    simulado: false,
    creado: true,
  };
  const etiqueta = etiquetaDe(ficha.nombre);

  async function procesar(entrada, ctx) {
    const { paso, pasos } = bitacora(ctx);
    const { archivo, ext, contenido, texto } = await leerEntrada(entrada);
    if (!ficha.acepta.includes(ext)) {
      throw new FuenteInvalida(`El ${ficha.nombre} lee ${ficha.acepta.join(", ")}; ${archivo} no es uno de esos.`);
    }
    const huella = sha(contenido);
    const clave = huella.slice(0, 10);
    const fuente = {
      id: `${ficha.tipo.replace(/_/g, "-")}-${clave}`,
      tipo: ficha.tipo,
      formato: null,
      titulo: `${etiqueta} · ${archivo}`,
      recibido_at: ctx.now().toISOString(),
      archivo,
      simulado: entrada.simulado ?? (await esEjemploSimulado(contenido)),
    };
    paso(`Recibí ${archivo}.`);

    const prompt = `Qué busca este agente (${ficha.nombre}):\n${ficha.instrucciones}\n\n${contextoObra(ctx.obra)}\n\nArchivo: ${archivo}\n${texto != null ? `Contenido:\n${texto}` : "El archivo va adjunto."}`;
    paso(`Leo ${archivo} con el modelo.`);
    const read = (file) => ctx.ask({ system: SYSTEM, prompt, images: file ? [file] : [], schema: SCHEMA, cacheKey: `agente-${ficha.tipo}-${hashKey(SYSTEM, prompt, huella)}` });
    const answer = texto != null || entrada.archivo ? await read(texto != null ? null : entrada.archivo)
      : await withAttachment(ext, contenido, read);

    const evidencia = IMAGEN.has(ext) ? "foto" : ext === ".csv" ? "fila" : "documento";
    const { observaciones, descartadas } = armarObservaciones(answer.observaciones ?? [], { ficha, fuente, clave, obra: ctx.obra, evidencia });
    fuente.resumen = answer.resumen || null;
    fuente.n_observaciones = observaciones.length;
    paso(`Saqué ${contar(observaciones)}${descartadas ? `; descarté ${descartadas} que no apuntaban a la obra` : ""}.`);
    return { fuente, observaciones, pasos };
  }

  return { agente, procesar };
}

/** Turns what the model read into observations of section 1; drops the ones that do not validate. */
export function armarObservaciones(leidas, { ficha, fuente, clave, obra, evidencia }) {
  const known = {
    item_id: new Set((obra.items ?? []).map((i) => i.id)),
    front_id: new Set((obra.fronts ?? []).map((f) => f.id)),
    constraint_id: new Set((obra.constraints ?? []).map((c) => c.id)),
  };
  const pick = (field, value) => (known[field].has(value) ? value : null);
  const candidatas = leidas.map((o, i) => ({
    id: `obs-${ficha.tipo}-${clave}-${i + 1}`,
    agente: ficha.tipo,
    fuente_id: fuente.id,
    item_id: pick("item_id", o.item_id),
    front_id: pick("front_id", o.front_id),
    constraint_id: pick("constraint_id", o.constraint_id),
    dice: o.dice,
    avance_pct: Number.isFinite(o.avance_pct) ? Math.min(100, Math.max(0, o.avance_pct)) : null,
    texto: String(o.texto ?? "").trim(),
    evidencia: { tipo: evidencia, ref: null, cita: o.cita ?? null },
    confianza: Number.isFinite(o.confianza) ? Math.min(1, Math.max(0, o.confianza)) : 0,
    recibido_at: fuente.recibido_at,
    simulado: fuente.simulado,
  }));
  const observaciones = candidatas.filter((o) => validarObservacion(o).length === 0);
  return { observaciones, descartadas: candidatas.length - observaciones.length };
}

/** validarFicha(ficha) → problems in Spanish; empty when the ficha can run. */
export function validarFicha(f) {
  const problems = [];
  if (!/^[a-z][a-z0-9_]*$/.test(f?.tipo ?? "")) problems.push("tipo inválido");
  if (typeof f?.nombre !== "string" || !f.nombre.trim()) problems.push("falta nombre");
  if (typeof f?.instrucciones !== "string" || !f.instrucciones.trim()) problems.push("faltan instrucciones");
  if (!Array.isArray(f?.acepta) || !f.acepta.length || f.acepta.some((e) => !EXTENSIONES.includes(e))) problems.push(`acepta debe ser parte de ${EXTENSIONES.join(", ")}`);
  if (!["borrador", "activo"].includes(f?.estado)) problems.push("estado debe ser borrador o activo");
  return problems;
}

/** Every ficha saved in data/agentes/, active or not. */
export async function leerFichas(dir = DIR_FICHAS) {
  let files;
  try {
    files = await fs.readdir(dir);
  } catch (e) {
    if (e.code === "ENOENT") return [];
    throw e;
  }
  const fichas = [];
  for (const file of files.filter((f) => f.endsWith(".json")).sort()) {
    const ficha = JSON.parse(await fs.readFile(path.join(dir, file), "utf8"));
    const problems = validarFicha(ficha);
    if (problems.length) throw new Error(`data/agentes/${file}: ${problems.join("; ")}`);
    fichas.push(ficha);
  }
  return fichas;
}

/** agentesCreados({ dir }) → [{ agente, procesar }] for every ficha with estado "activo", for the registry. */
export async function agentesCreados({ dir = DIR_FICHAS } = {}) {
  return (await leerFichas(dir)).filter((f) => f.estado === "activo").map(agenteDesdeFicha);
}

export async function guardarFicha(ficha, dir = DIR_FICHAS) {
  const problems = validarFicha(ficha);
  if (problems.length) throw new Error(`Ficha inválida: ${problems.join("; ")}`);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, `${ficha.tipo}.json`), JSON.stringify(ficha, null, 2) + "\n");
}
