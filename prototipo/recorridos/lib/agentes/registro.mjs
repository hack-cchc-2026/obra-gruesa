// The agent registry (AGENTES.md, section 2): every information agent the orchestrator can receive from.
// A module of lib/agentes/ that exports `agente` is an agent and must also export `procesar`; other
// modules there are helpers. Each type of
// lib/fuentes.mjs without its own module gets a factory agent that reads the example set and the
// simulated upload of lib/fuentes.mjs, so the flow runs before every agent lands.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { detectTipo, emptyFuentes, FuenteInvalida, TIPOS, withUpload } from "../fuentes.mjs";
import { desdeEvidencia } from "./observacion.mjs";
import { agentesCreados } from "./generico.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NOT_AGENTS = new Set(["observacion.mjs", "registro.mjs", "creador.mjs", "generico.mjs"]);

const FABRICA = {
  video: { nombre: "Agente de video", descripcion: "Lee el recorrido en video y lo compara con el anterior.", acepta: [".mp4", ".mov", ".m4v", ".webm"] },
  whatsapp: { nombre: "Agente WhatsApp", descripcion: "Lee el chat de la obra: texto, fotos y audios.", acepta: [".txt", ".zip", ".opus", ".ogg", ".m4a"] },
  orden_compra: { nombre: "Agente orden de compra", descripcion: "Lee las órdenes de compra y sus despachos.", acepta: [".pdf"] },
  plano: { nombre: "Agente de planos", descripcion: "Lee las láminas y sus revisiones.", acepta: [".pdf", ".dwg", ".dxf"] },
  foto: { nombre: "Agente de fotos", descripcion: "Lee las fotos sueltas de la obra.", acepta: [".jpg", ".jpeg", ".png", ".heic", ".webp"] },
  gantt: { nombre: "Agente carta Gantt", descripcion: "Lee el programa de la obra.", acepta: [".xlsx", ".xls", ".csv", ".mpp"] },
  planificacion: { nombre: "Agente planificación del día", descripcion: "Lee lo que la obra planificó hacer hoy.", acepta: [".xlsx", ".csv", ".pdf", ".txt"] },
};

/** Valid when it has a type, a name and a procesar function; returns the problems in Spanish. */
export function validarAgente(mod) {
  const problems = [];
  if (!/^[a-z][a-z0-9_]*$/.test(mod?.agente?.tipo ?? "")) problems.push("agente.tipo inválido");
  if (typeof mod?.agente?.nombre !== "string") problems.push("falta agente.nombre");
  if (typeof mod?.procesar !== "function") problems.push("falta procesar()");
  return problems;
}

function fromPayload(tipo, payload) {
  const fuentes = payload.fuentes.filter((f) => f.tipo === tipo);
  const byId = new Map(fuentes.map((f) => [f.id, f]));
  const observaciones = payload.evidencias.filter((e) => byId.has(e.fuente_id)).map((e) => desdeEvidencia(e, byId.get(e.fuente_id)));
  return { fuente: fuentes[0] ?? null, fuentes, observaciones, planificacion: tipo === "planificacion" ? payload.planificacion : undefined };
}

/** Factory agent of one type: the example set, or the simulated reading of an upload. */
export function agenteDeFabrica(tipo, ejemplo) {
  const agente = { tipo, ...FABRICA[tipo], usa_modelo: false, simulado: true, fabrica: true };
  async function procesar(entrada, ctx) {
    if (tipo === "video") throw new FuenteInvalida("El video se sube como recorrido, no como fuente.");
    const payload = entrada.ejemplo
      ? { fuentes: ejemplo.fuentes, evidencias: ejemplo.evidencias, planificacion: ejemplo.planificacion }
      : withUpload(emptyFuentes(), { tipo, nombre: entrada.nombre, formato: entrada.formato }, { ejemplo, now: ctx.now() });
    const result = fromPayload(tipo, payload);
    const pasos = result.fuentes.map((f) => {
      const n = result.observaciones.filter((o) => o.fuente_id === f.id).length;
      return { texto: `Leí ${f.titulo}: ${n === 1 ? "1 observación" : `${n} observaciones`}.` };
    });
    for (const p of pasos) ctx.paso(p.texto);
    return { ...result, pasos };
  }
  return { agente, procesar };
}

/**
 * cargarRegistro({ ejemplo, dir, fichasDir }) → { agentes(), porTipo(tipo), porArchivo(nombre), registrar(mod) }
 * Each entry is the module itself: { agente, procesar }. The active fichas of the agent creator
 * (data/agentes/, or fichasDir) come last.
 */
export async function cargarRegistro({ ejemplo, dir = HERE, fichasDir }) {
  const byTipo = new Map();
  const registrar = (mod) => {
    const problems = validarAgente(mod);
    if (problems.length) throw new Error(`Agente inválido: ${problems.join("; ")}`);
    byTipo.set(mod.agente.tipo, mod);
    return mod;
  };
  for (const tipo of TIPOS) registrar(agenteDeFabrica(tipo, ejemplo));
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs") && !NOT_AGENTS.has(f)).sort();
  for (const file of files) {
    const mod = await import(pathToFileURL(path.join(dir, file)).href);
    if (!("agente" in mod)) continue;
    if (validarAgente(mod).length) throw new Error(`lib/agentes/${file}: ${validarAgente(mod).join("; ")}`);
    registrar(mod);
  }
  for (const mod of await agentesCreados({ dir: fichasDir })) registrar(mod);
  return {
    agentes: () => [...byTipo.values()],
    porTipo: (tipo) => byTipo.get(tipo) ?? null,
    porArchivo(nombre = "") {
      const guess = detectTipo(nombre);
      if (guess && byTipo.has(guess)) return byTipo.get(guess);
      const ext = path.extname(nombre).toLowerCase();
      return [...byTipo.values()].find((m) => m.agente.acepta?.includes(ext)) ?? null;
    },
    registrar,
  };
}
