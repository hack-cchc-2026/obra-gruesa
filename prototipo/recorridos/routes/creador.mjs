// Routes of the agent creator (AGENTES.md, sections 4 and 5).
import { createHash } from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ask as askModel, LlmUnavailable } from "../lib/llm.mjs";
import { FuenteInvalida } from "../lib/fuentes.mjs";
import { CreadorInvalido, crearAgente, revisarEjemplo } from "../lib/agentes/creador.mjs";
import { agenteDesdeFicha, DIR_FICHAS, guardarFicha, leerFichas } from "../lib/agentes/generico.mjs";

const DATA = fileURLToPath(new URL("../data/", import.meta.url));
const MAX_BYTES = 10 * 1024 * 1024;
const sha = (buf) => createHash("sha256").update(buf).digest("hex");

async function readRaw(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new CreadorInvalido("El ejemplo pesa más de 10 MB. Sube uno más liviano.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * crearRutas({ fichasDir, subidasDir, ejemplosDir, obra, ask, now }) → routes. Drafts live in memory
 * until activated; activating writes data/agentes/<tipo>.json and registers the agent when the
 * server passes a registry in ctx.
 */
export function crearRutas({
  fichasDir = DIR_FICHAS,
  subidasDir = path.join(DATA, "subidas", "agentes"),
  ejemplosDir = path.join(DATA, "fixtures", "agentes"),
  obra = JSON.parse(fs.readFileSync(path.join(DATA, "obra.json"), "utf8")),
  ask = askModel,
  now = () => new Date(),
} = {}) {
  const borradores = new Map();
  const ejemplos = fs.existsSync(ejemplosDir) ? fs.readdirSync(ejemplosDir).filter((f) => !f.startsWith(".")) : [];
  const simulados = new Set(ejemplos.map((f) => sha(fs.readFileSync(path.join(ejemplosDir, f)))));

  async function crear(req, res, url, params, { send }) {
    const nombreTipo = url.searchParams.get("nombre_tipo");
    const archivo = path.basename(url.searchParams.get("archivo") || "");
    try {
      revisarEjemplo({ nombreTipo, archivo });
      const contenido = await readRaw(req);
      if (!contenido.length) throw new CreadorInvalido("El ejemplo llegó vacío.");
      const simulado = simulados.has(sha(contenido));
      const dir = path.join(subidasDir, `${Date.now().toString(36)}-${sha(contenido).slice(0, 8)}`);
      await fsp.mkdir(dir, { recursive: true });
      const ruta = path.join(dir, archivo || "ejemplo");
      await fsp.writeFile(ruta, contenido);
      const { ficha, prueba } = await crearAgente({ nombreTipo, archivo, ruta, contenido, simulado, obra, ask, now });
      borradores.set(ficha.tipo, ficha);
      return send(res, 200, { ficha, prueba });
    } catch (e) {
      if (e instanceof CreadorInvalido || e instanceof FuenteInvalida) return send(res, 400, { mensaje: e.message });
      if (e instanceof LlmUnavailable) return send(res, 503, { mensaje: `El creador no pudo leer el ejemplo: ${e.message}` });
      throw e;
    }
  }

  async function activar(req, res, url, [tipo], { send, registro }) {
    const guardada = (await leerFichas(fichasDir)).find((f) => f.tipo === tipo);
    const ficha = borradores.get(tipo) ?? guardada;
    if (!ficha) return send(res, 404, { mensaje: "No hay un agente en borrador con ese tipo. Créalo de nuevo desde Fuentes." });
    const activa = { ...ficha, estado: "activo" };
    await guardarFicha(activa, fichasDir);
    borradores.delete(tipo);
    registro?.registrar(agenteDesdeFicha(activa));
    return send(res, 200, { ficha: activa });
  }

  async function creados(req, res, url, params, { send }) {
    const guardadas = await leerFichas(fichasDir);
    const tipos = new Set(guardadas.map((f) => f.tipo));
    return send(res, 200, { agentes: [...guardadas, ...[...borradores.values()].filter((f) => !tipos.has(f.tipo))] });
  }

  function ejemplo(req, res, url, [file], { send }) {
    if (!ejemplos.includes(file)) return send(res, 404, { mensaje: "Ese ejemplo no existe." });
    res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-cache" });
    res.end(fs.readFileSync(path.join(ejemplosDir, file)));
  }

  return [
    ["POST", /^\/api\/agentes\/crear$/, crear],
    ["POST", /^\/api\/agentes\/([a-z][a-z0-9_]*)\/activar$/, activar],
    ["GET", /^\/api\/agentes\/creados$/, creados],
    ["GET", /^\/api\/agentes\/ejemplos\/([a-z0-9-]+\.txt)$/, ejemplo],
  ];
}

export const routes = crearRutas();
