// Recorridos prototype server: node:http, no dependencies, port 4320.
// Serves web/, the frames of each walkthrough, and the API and SSE stream of SPEC.md.
import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { pipeline as streamPipeline } from "node:stream/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { findCachedWalkthrough, loadModules, runPipeline } from "./lib/pipeline.mjs";
import { detectTipo, emptyFuentes, FuenteInvalida, loadEjemplo, TIPOS, withEjemplo, withVideo } from "./lib/fuentes.mjs";
import { acceptedRecord, cleanDecisions } from "./lib/aceptar.mjs";
import { ask } from "./lib/llm.mjs";
import { cargarRegistro } from "./lib/agentes/registro.mjs";
import { createEstadoAgentes } from "./lib/estado-agentes.mjs";
import { createOrquestador, evidenciasDe, fuentesDe, observacionesDeVideo, tarjetas } from "./lib/orquestador.mjs";
import { validateVideo } from "./lib/frames.mjs";
import { matchesFollowup, reviewedRisks, tomorrowRisks } from "./lib/manana.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(ROOT, "data");
const STATE_FILE = path.resolve(process.env.RECORRIDOS_STATE_FILE || path.join(DATA, "estado.json"));
const WEB = path.join(ROOT, "web");
const THREE = path.join(ROOT, "../maqueta/vendor");
const UPLOADS = path.join(DATA, "subidas");
const FUENTES = path.join(DATA, "fixtures", "fuentes");
const ROUTES = path.join(ROOT, "routes");
const MODELS = path.resolve(process.env.RECONSTRUCTIONS_DIR || path.join(DATA, "modelos"));
const SPARK = path.join(ROOT, "node_modules/@sparkjsdev/spark/dist/spark.module.js");
const THREE_PASS = path.join(ROOT, "node_modules/three/examples/jsm/postprocessing/Pass.js");
const MODEL_NAMES = ["modelo.glb", "piso-0.glb", "piso-1.glb", "piso-2.glb", "modelo.spz", "modelo.ply", "paradas.json"];
const PORT = Number(process.env.PORT || 4320);
const HOST = process.env.HOST || "127.0.0.1";
const PACE_MS = Number(process.env.DEMO_PACE_MS || 350);
const MAX_SOURCE_BYTES = 5 * 1024 * 1024;
const COMMITTED = new Set(["r1", "r2"]);

const VIDEO_TYPES = { ".mp4": "video/mp4", ".mov": "video/quicktime", ".m4v": "video/mp4", ".webm": "video/webm" };
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".glb": "model/gltf-binary", ...VIDEO_TYPES };

const readJson = async (file) => JSON.parse(await fsp.readFile(file, "utf8"));
const obra = await readJson(path.join(DATA, "obra.json"));
const r1 = await readJson(path.join(DATA, "recorridos", "r1", "meta.json"));
const r2 = await readJson(path.join(DATA, "recorridos", "r2", "meta.json"));
const { modules, sources } = await loadModules();
const ejemploFuentes = await loadEjemplo(FUENTES);
for (const [file, source] of Object.entries(sources)) {
  console.log(`[pipeline] lib/${file}: ${source === "real" ? "módulo real" : "stand-in con data/fixtures"}`);
}
const registro = await cargarRegistro({ ejemplo: ejemploFuentes });
const estado = createEstadoAgentes({ registro, emit });
const orquestador = createOrquestador({
  obra, ask, eventos: estado, emit,
  contexto: () => ({ planItems: state.plan_update?.items ?? [], decisiones: state.decisiones ?? null }),
});

// Replies the demo shows after "Seguir". They are simulated and the page labels them as such.
const SIMULATED_REPLIES = {
  "M1:A03": "Dale. Partimos a las 8:00 por el tramo de abajo y dejamos paso libre hasta las 10:00.",
  "M2:A05": "Quedó terminada el sábado. Te mando la foto del muro en un rato.",
  "M2:A07": "Lo reviso hoy a las 17:00 y te aviso cuando esté firmado.",
  "M3:A09": "Con 2 no alcanzamos las dos. Movamos el acceso al miércoles.",
  "M4:A09": "Sí, la retiramos el sábado. Va foto desde la escalera.",
};

let state = freshState();
function freshState() {
  return { run: null, running: false, log: [], recorridos: [r1], front_states: null, changes: null, plan_update: null, manana: null, seguimiento: [], aceptado: null, decisiones: null };
}
let uploading = false;

const liveWhatsApp = () => orquestador.observaciones().filter((o) => o.agente === "whatsapp" && !o.simulado);

function updateLiveTomorrow(force = false) {
  if (!state.plan_update || !state.manana) return;
  const observaciones = liveWhatsApp();
  if (!observaciones.length && !force) return;
  state.manana = tomorrowRisks({ obra, changes: state.changes, plan_update: state.plan_update, observaciones, previousCards: state.manana });
  return state.manana;
}

const clients = new Set();
let fuentes = emptyFuentes();
let sourceGeneration = 0;
let committedReviews = orquestador.snapshot();
try {
  const saved = await readJson(STATE_FILE);
  if (saved.state) {
    state = { ...freshState(), ...saved.state, running: false };
    fuentes = saved.fuentes;
    orquestador.restore(saved.reviews);
    committedReviews = orquestador.snapshot();
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

function saveDay(next = state, nextFuentes = fuentes, reviews = committedReviews) {
  const temporary = `${STATE_FILE}.tmp`;
  const incomplete = next.run && !next.plan_update;
  const committed = {
    state: incomplete ? { ...freshState(), decisiones: next.decisiones } : next,
    fuentes: incomplete ? { ...nextFuentes, fuentes: nextFuentes.fuentes.filter((f) => f.tipo !== "video") } : nextFuentes,
    reviews: incomplete && reviews.fuentes.some((f) => f.tipo === "video") ? orquestador.sinRecorrido() : reviews,
  };
  fs.writeFileSync(temporary, JSON.stringify(committed));
  fs.renameSync(temporary, STATE_FILE);
  state = next;
  committedReviews = committed.reviews;
}

function clearSavedDay() {
  fs.rmSync(STATE_FILE, { force: true });
}

function setFuentes(next) {
  fuentes = next;
  for (const res of clients) res.write(`event: fuentes\ndata: ${JSON.stringify(fuentes)}\n\n`);
}

function publish(event, data) {
  for (const res of clients) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function emit(event, data) {
  state.log.push({ event, data });
  if (event === "lectura.listo") state.front_states = data.front_states;
  if (event === "comparacion.listo") state.changes = data.changes;
  publish(event, data);
}

async function startRun({ walkthrough, video, framesDir, outDir, cachedWalkthrough }) {
  await orquestador.esperarEntregas();
  if (state.running || (uploading && !video)) return false;
  walkthrough.frames_dir = framesDir || outDir;
  const inputs = { ...fuentes, fuentes: fuentes.fuentes.filter((f) => f.tipo !== "video") };
  const reviews = orquestador.sinRecorrido();
  saveDay(freshState(), inputs, reviews);
  orquestador.restore(reviews);
  state = { ...state, run: walkthrough, running: true };
  state.recorridos.push(walkthrough);
  for (const res of clients) res.write(`event: reinicio\ndata: {}\n\n`);
  setFuentes(withVideo(inputs, walkthrough));
  const fuente = fuentes.fuentes.find((f) => f.id === `video-${walkthrough.id}`);
  let proposed;
  const pipelineEmit = (event, data) => {
    if (event === "plan.propuesto") {
      proposed = data;
      return;
    }
    if (event === "manana.listo") {
      const observaciones = observacionesDeVideo(state.changes, walkthrough);
      estado.paso("video", `Entregué ${observaciones.length} observaciones al orquestador.`, fuente.id);
      orquestador.onEntrega({
        agente: "video", fuente, observaciones, cambios: state.changes,
        contexto: { planItems: proposed.plan_update.items },
      }, (reviews) => {
        estado.estado("video", "listo", fuente.id);
        state.plan_update = proposed.plan_update;
        state.manana = data.manana;
        const tomorrow = updateLiveTomorrow() ? { ...data, manana: state.manana } : data;
        state.running = false;
        state.log.push({ event: "plan.propuesto", data: proposed }, { event, data: tomorrow }, { event: "revisiones.actualizadas", data: reviews });
        try { saveDay(state, fuentes, orquestador.snapshot()); } catch (e) { console.error("[pipeline]", e); }
        publish("plan.propuesto", proposed);
        publish(event, tomorrow);
        publish("revisiones.actualizadas", reviews);
      }).catch((e) => {
        state.running = false;
        console.error("[orquestador]", e);
      });
      return;
    }
    emit(event, data);
    videoAgent(event, data, fuente);
  };
  runPipeline({ walkthrough, video, framesDir, outDir, cachedWalkthrough, obra, emit: pipelineEmit, paceMs: PACE_MS, modules, sources })
    .catch((e) => {
      state.running = false;
      console.error("[pipeline]", e);
    });
  return true;
}

// The walkthrough pipeline is the video agent: its steps go to the agents' log.
function videoAgent(event, data, fuente) {
  if (event === "recorrido.creado") {
    estado.archivos("video", [fuente]);
    estado.estado("video", "trabajando", fuente.id);
  }
  if (event === "lectura.lote") estado.paso("video", `Leí ${data.frames.length} cuadros: ${data.observaciones.length} observaciones.`, fuente.id);
  if (event === "comparacion.listo") estado.paso("video", `Comparé con el recorrido anterior: ${data.changes.length} cambios.`, fuente.id);
  if (event === "error") estado.estado("video", "error", fuente.id);
}

const agentCtx = (tipo, fuente_id) => ({ obra, ask, now: () => new Date(), paso: (texto) => estado.paso(tipo, texto, fuente_id) });

// A planificación agent may give its partidas only as observations; then they are the day's plan.
function planificacionDe(tipo, result) {
  if (result.planificacion !== undefined || tipo !== "planificacion") return result.planificacion;
  const fuente = result.fuente ?? result.fuentes?.[0];
  return { fuente_id: fuente?.id ?? null, fecha: obra.today, items: result.observaciones.filter((o) => o.item_id).map((o) => ({ item_id: o.item_id, meta: o.texto || null })) };
}

/** Runs one agent and saves its inputs with the resulting orchestrator delivery. */
async function runAgent(agent, entrada, generation = sourceGeneration) {
  const { tipo } = agent.agente;
  estado.estado(tipo, "trabajando");
  let result;
  try {
    result = await agent.procesar(entrada, agentCtx(tipo));
  } catch (e) {
    estado.estado(tipo, "error");
    throw e;
  }
  if (generation !== sourceGeneration) return;
  const leidas = fuentesDe(result);
  const observaciones = result.observaciones ?? [];
  const planificacion = planificacionDe(tipo, result);
  estado.archivos(tipo, leidas);
  estado.estado(tipo, "listo", leidas[0]?.id);
  const source = { fuentes: leidas, evidencias: evidenciasDe(observaciones, leidas), planificacion };
  const entrega = { agente: tipo, fuentes: leidas, observaciones, planificacion };
  await orquestador.onEntrega(entrega, (reviews) => {
    if (generation !== sourceGeneration) return;
    const next = withEjemplo(fuentes, source);
    const manana = tipo === "whatsapp" && !entrada.ejemplo && updateLiveTomorrow();
    const events = [{ event: "revisiones.actualizadas", data: reviews }];
    if (manana) events.push({ event: "manana.listo", data: { manana } });
    saveDay({ ...state, log: [...state.log, ...events] }, next, orquestador.snapshot());
    if (!entrada.ejemplo) setFuentes(next);
    else fuentes = next;
    for (const { event, data } of events) publish(event, data);
  });
}

function framesDirFor(id) {
  return COMMITTED.has(id) ? path.join(DATA, "recorridos", id, "frames") : path.join(UPLOADS, id, "frames");
}

const unavailableFile = (error) => ["ENOENT", "ENOTDIR", "EACCES", "EPERM"].includes(error.code);

async function modelExists(file) {
  try {
    await fsp.access(file, fs.constants.R_OK);
    return (await fsp.stat(file)).isFile();
  } catch (error) {
    if (!unavailableFile(error)) throw error;
    return false;
  }
}

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function readBody(req, body) {
  let raw = "";
  if (body) raw = body.toString("utf8");
  else for await (const chunk of req) raw += chunk;
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    throw new FuenteInvalida("El cuerpo JSON no es válido.");
  }
}

async function readSourceBody(req) {
  if (Number(req.headers["content-length"]) > MAX_SOURCE_BYTES) return null;
  const chunks = [];
  let length = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > MAX_SOURCE_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, length);
}

function sourceTooLarge(req, res) {
  // Discard remaining bytes without buffering. Closing mid-upload can hide the 413 behind EPIPE.
  req.resume();
  return send(res, 413, { mensaje: "La fuente supera el límite de 5 MB." });
}

async function serveFile(res, file, cache = "no-cache", range) {
  let handle;
  try {
    handle = await fsp.open(file);
  } catch (error) {
    if (!unavailableFile(error)) throw error;
    return send(res, 404, { mensaje: "No existe" });
  }
  try {
    const st = await handle.stat();
    if (!st.isFile()) return send(res, 404, { mensaje: "No existe" });
    const headers = { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "content-length": st.size, "cache-control": cache };
    let bounds;
    if (range !== undefined) {
      headers["accept-ranges"] = "bytes";
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
        if (match && (match[1] || match[2])) {
          const start = match[1] ? Number(match[1]) : Math.max(0, st.size - Number(match[2]));
          const end = Math.min(st.size - 1, match[1] && match[2] ? Number(match[2]) : st.size - 1);
          if (start <= end) {
            bounds = { start, end };
            headers["content-range"] = "bytes " + start + "-" + end + "/" + st.size;
            headers["content-length"] = end - start + 1;
          }
        }
        if (!bounds) {
          res.writeHead(416, { "accept-ranges": "bytes", "content-range": "bytes */" + st.size });
          return res.end();
        }
      }
    }
    res.writeHead(bounds ? 206 : 200, headers);
    await streamPipeline(handle.createReadStream({ autoClose: false, ...bounds }), res);
  } finally {
    await handle.close();
  }
}

const routes = [
  ["GET", /^\/vendor\/(three\.(?:module|core)\.js)$/, (req, res, url, [file]) =>
    serveFile(res, path.join(THREE, file))],
  ["GET", /^\/vendor\/spark\.module\.js$/, (req, res) => serveFile(res, SPARK)],
  ["GET", /^\/vendor\/addons\/postprocessing\/Pass\.js$/, (req, res) => serveFile(res, THREE_PASS)],
  ["GET", /^\/vendor\/(addons\/(?:loaders\/GLTFLoader|utils\/(?:BufferGeometryUtils|SkeletonUtils))\.js)$/, (req, res, url, [file]) =>
    serveFile(res, path.join(THREE, file))],

  ["GET", /^\/api\/estado$/, (req, res) =>
    send(res, 200, {
      obra,
      recorridos: state.recorridos,
      plan_update: state.plan_update ?? undefined,
      manana: state.manana ?? undefined,
      seguimiento: state.seguimiento,
      aceptado: state.aceptado,
      plan_aceptado: state.plan_aceptado,
      decisiones: state.decisiones ?? undefined,
      en_proceso: state.running,
      modulos: sources,
    })],

  ["GET", /^\/api\/eventos$/, (req, res) => {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
    res.write("retry: 2000\n\n");
    for (const { event, data } of state.log) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    res.write(`event: fuentes\ndata: ${JSON.stringify(fuentes)}\n\n`);
    res.write("event: sync\ndata: {}\n\n");
    clients.add(res);
    const ping = setInterval(() => res.write(": ping\n\n"), 15000);
    req.on("close", () => { clients.delete(res); clearInterval(ping); });
  }],

  ["POST", /^\/api\/recorridos\/ejemplo$/, async (req, res) => {
    if (state.running || uploading) return send(res, 409, { mensaje: "Ya hay un recorrido en proceso." });
    const walkthrough = { ...r2 };
    if (!await startRun({ walkthrough, framesDir: framesDirFor("r2") })) return send(res, 409, { mensaje: "Ya hay un recorrido en proceso." });
    send(res, 202, { id: walkthrough.id });
  }],

  ["POST", /^\/api\/recorridos$/, async (req, res, url) => {
    if (state.running || uploading) return send(res, 409, { mensaje: "Ya hay un recorrido en proceso." });
    const nombre = path.basename((url.searchParams.get("nombre") || "video.mp4").replaceAll("\\", "/"));
    const ext = path.extname(nombre).toLowerCase();
    if (!Object.hasOwn(VIDEO_TYPES, ext)) return send(res, 400, { mensaje: "Elige un video MP4, MOV, M4V o WebM." });
    const id = `sub-${randomUUID()}`;
    const dir = path.join(UPLOADS, id);
    const video = path.join(dir, `video${ext}`);
    uploading = true;
    let started = false;
    try {
      await fsp.mkdir(dir, { recursive: true });
      await streamPipeline(req, fs.createWriteStream(video));
      if (!(await fsp.stat(video)).size) return send(res, 400, { mensaje: "El video llegó vacío." });
      try {
        await validateVideo(video);
      } catch (error) {
        if (error.message.includes("No encuentro ffmpeg")) return send(res, 503, { mensaje: error.message });
        return send(res, 400, { mensaje: "No pude leer el archivo como video." });
      }
      const cachedWalkthrough = await findCachedWalkthrough(video, [r1, r2]);
      const framesDir = cachedWalkthrough && framesDirFor(cachedWalkthrough.id);
      const walkthrough = { id, label: "Recorrido de hoy", date: obra.today, date_label: "Fecha de la demo: el video no trae fecha de grabación", source: "video", file: nombre, author_id: "A02", frames: [], media: `/api/recorridos/${id}/video${ext}` };
      if (!await startRun({ walkthrough, video, framesDir, outDir: path.join(dir, "frames"), cachedWalkthrough })) return send(res, 409, { mensaje: "Ya hay un recorrido en proceso." });
      started = true;
      send(res, 202, { id });
    } finally {
      uploading = false;
      if (!started) await fsp.rm(dir, { recursive: true, force: true });
    }
  }],

  ["GET", /^\/api\/recorridos\/(sub-[a-f0-9-]{36})\/(video\.(?:mp4|mov|m4v|webm))$/, (req, res, url, [id, file]) =>
    serveFile(res, path.join(UPLOADS, id, file), "no-cache", req.headers.range ?? "")],
  ["GET", /^\/api\/recorridos\/contraste\/(r1|r2)-(escalera|hall|pasarela|patio)\.jpg$/, (req, res, url, [round, front]) =>
    serveFile(res, path.join(ROOT, "../datos/recorridos", `${round}-${front}.jpg`))],
  ["GET", /^\/api\/recorridos\/([a-z0-9-]+)\/frames\/(t\d{3}\.jpg)$/, (req, res, url, [id, file]) =>
    serveFile(res, path.join(framesDirFor(id), file), "public, max-age=3600")],

  // The browser and the node tests share one copy of the recommendation rules. Served from lib/
  // instead of a symlink in web/, which git checks out as a plain text file on Windows.
  ["GET", /^\/recomendar\.js$/, (req, res) => serveFile(res, path.join(ROOT, "lib", "recomendar.mjs"))],
  ["GET", /^\/manana-risks\.js$/, (req, res) => serveFile(res, path.join(ROOT, "lib", "manana.mjs"))],

  ["GET", /^\/api\/fuentes$/, (req, res) => send(res, 200, fuentes)],

  ["POST", /^\/api\/fuentes\/whatsapp$/, async (req, res) => {
    const body = await readSourceBody(req);
    if (body === null) return sourceTooLarge(req, res);
    const entrada = await readBody(req, body);
    await runAgent(registro.porTipo("whatsapp"), {
      texto: entrada?.texto ?? entrada?.text, actor_id: entrada?.actor_id, item_id: entrada?.item_id,
    });
    send(res, 200, fuentes);
  }],

  ["POST", /^\/api\/fuentes\/ejemplo$/, async (req, res) => {
    const tipos = TIPOS.filter((tipo) => ejemploFuentes.fuentes.some((f) => f.tipo === tipo));
    const generation = sourceGeneration;
    for (const tipo of tipos) {
      if (generation !== sourceGeneration) break;
      await runAgent(registro.porTipo(tipo), { nombre: "ejemplo", ejemplo: true }, generation);
    }
    setFuentes(fuentes);
    send(res, 200, fuentes);
  }],

  ["POST", /^\/api\/fuentes$/, async (req, res, url) => {
    const body = await readSourceBody(req);
    if (body === null) return sourceTooLarge(req, res);
    let input;
    if (String(req.headers["content-type"]).startsWith("application/json")) {
      input = await readBody(req, body);
    } else {
      if (!body.length) return send(res, 400, { mensaje: "El archivo llegó vacío." });
      input = { tipo: url.searchParams.get("tipo") || undefined, nombre: url.searchParams.get("nombre") || undefined, formato: url.searchParams.get("formato") || undefined, contenido: body };
    }
    try {
      const nombre = path.basename(input.nombre || "archivo");
      const agent = input.tipo ? registro.porTipo(input.tipo) : registro.porTipo(detectTipo(nombre)) ?? registro.porArchivo(nombre);
      if (!agent) throw new FuenteInvalida(`No reconozco el tipo de "${nombre}". Elige el tipo de fuente.`);
      if (agent.agente.tipo === "video") throw new FuenteInvalida("El video se sube como recorrido, no como fuente.");
      await runAgent(agent, { ...input, nombre });
      if (input.ejemplo) setFuentes(fuentes);
    } catch (e) {
      if (e instanceof FuenteInvalida) return send(res, 400, { mensaje: e.message });
      throw e;
    }
    send(res, 200, fuentes);
  }],

  ["DELETE", /^\/api\/fuentes$/, async (req, res) => {
    sourceGeneration++;
    await orquestador.quitarFuentes((reviews) => {
      const next = emptyFuentes();
      const hadLive = committedReviews.observaciones.some((o) => o.agente === "whatsapp" && !o.simulado);
      const manana = hadLive && updateLiveTomorrow(true);
      const events = [{ event: "revisiones.actualizadas", data: reviews }];
      if (manana) events.push({ event: "manana.listo", data: { manana } });
      saveDay({ ...state, log: [...state.log, ...events] }, next, orquestador.snapshot());
      setFuentes(next);
      for (const { event, data } of events) publish(event, data);
    });
    send(res, 200, fuentes);
  }],

  ["GET", /^\/api\/fuentes\/media\/([a-z0-9-]+\.svg)$/, (req, res, url, [file]) => serveFile(res, path.join(FUENTES, "media", file))],

  ["GET", /^\/api\/recorridos\/([a-z0-9-]+)\/modelos$/, async (req, res, url, [id]) => {
    const files = await Promise.all(MODEL_NAMES.map(async (name) =>
      await modelExists(path.join(MODELS, id, name)) ? name : null));
    send(res, 200, { files: files.filter(Boolean) });
  }],
  ["GET", /^\/api\/recorridos\/([a-z0-9-]+)\/modelos\/([^/]+)$/, (req, res, url, [id, model]) =>
    MODEL_NAMES.includes(model) ? serveFile(res, path.join(MODELS, id, model)) : send(res, 404, { mensaje: "No existe" })],

  ["POST", /^\/api\/plan\/aceptar$/, async (req, res) => {
    const body = await readBody(req);
    if (!state.plan_update) return send(res, 409, { mensaje: "Todavía no hay una actualización del programa para aceptar." });
    const aceptado = acceptedRecord({ state, body });
    if (!aceptado.plan_aceptado) return send(res, 400, { mensaje: "Falta el programa actualizado para confirmar." });
    saveDay({ ...state, aceptado: { accepted_at: aceptado.accepted_at, accepted_by: aceptado.accepted_by },
      plan_aceptado: aceptado.plan_aceptado, decisiones: aceptado.decisiones });
    send(res, 200, state.aceptado);
  }],

  ["POST", /^\/api\/revision\/decision$/, async (req, res) => {
    const { id, decision } = await readBody(req);
    const decisions = typeof id === "string" ? cleanDecisions({ [id]: decision }) : {};
    if (!Object.keys(decisions).length) return send(res, 400, { mensaje: "La decisión de la revisión no es válida." });
    const review = orquestador.vigentes().revisiones.find((r) => r.id === id) ?? tarjetas({
      changes: state.changes ?? [], planItems: state.plan_update?.items, observaciones: orquestador.observaciones(), obra,
    }).find((r) => r.id === id);
    if (!review) return send(res, 404, { mensaje: "Esa revisión no existe." });
    if (state.decisiones?.[id] === decision) return send(res, 200, {});
    const carried = state.plan_aceptado?.items.filter((i) => i.report_id && i.id !== review.item_id);
    saveDay({ ...state, decisiones: { ...state.decisiones, ...decisions }, aceptado: null,
      plan_aceptado: carried?.length ? { items: carried } : null });
    send(res, 200, {});
  }],

  ["POST", /^\/api\/seguir$/, async (req, res) => {
    const { manana_id, to_id, text, decisiones, blocker: requestedBlocker, request } = await readBody(req);
    const risks = reviewedRisks({ obra, changes: state.changes ?? [], plan: state.plan_update, risks: state.manana,
      decisions: cleanDecisions(decisiones ?? state.decisiones), observaciones: liveWhatsApp() });
    const risk = risks?.find((m) => m.id === manana_id);
    const follow = risk?.follow.find((f) => f.to_id === to_id);
    if (!follow) return send(res, 404, { mensaje: "No hay un mensaje de seguimiento para ese riesgo y esa persona." });
    const blocker = follow.blocker ?? null;
    if ((requestedBlocker !== undefined && requestedBlocker !== blocker) || (request !== undefined && request !== follow.text))
      return send(res, 409, { mensaje: "Cambió el motivo del seguimiento. Revisa el aviso antes de enviarlo." });
    const existing = state.seguimiento.find((m) => matchesFollowup(m, manana_id, follow));
    if (existing) return send(res, 200, { mensaje: existing });
    const mensaje = { id: randomUUID(), manana_id, to_id, blocker, request: follow.text, channel: follow.channel, text: typeof text === "string" && text.trim() ? text.trim() : follow.text, sent_at: new Date().toISOString(), status: "esperando_respuesta", reply: null };
    saveDay({ ...state, seguimiento: [...state.seguimiento, mensaje] });
    send(res, 200, { mensaje });
  }],

  ["POST", /^\/api\/seguir\/([A-Za-z0-9-]+)\/respuesta$/, (req, res, url, [id]) => {
    const existing = state.seguimiento.find((m) => m.id === id);
    if (!existing) return send(res, 404, { mensaje: "Ese seguimiento no existe." });
    if (existing.reply) return send(res, 200, { mensaje: existing });
    const mensaje = { ...existing, status: "respondido", reply: {
      text: (!existing.blocker && SIMULATED_REPLIES[`${existing.manana_id}:${existing.to_id}`]) || "Recibido, te confirmo en un rato.",
      at: new Date().toISOString(), simulated: true,
    } };
    saveDay({ ...state, seguimiento: state.seguimiento.map((m) => m.id === id ? mensaje : m) });
    send(res, 200, { mensaje });
  }],

  ["POST", /^\/api\/reiniciar$/, (req, res) => {
    if (state.running || uploading) return send(res, 409, { mensaje: "Espera a que termine el recorrido en proceso." });
    clearSavedDay();
    sourceGeneration++;
    state = freshState();
    orquestador.reiniciar();
    committedReviews = orquestador.snapshot();
    estado.reiniciar();
    for (const c of clients) c.write(`event: reinicio\ndata: {}\n\n`);
    setFuentes(emptyFuentes());
    send(res, 200, {});
  }],
];

// Route modules: each routes/*.mjs exports `routes = [[method, regex, handler(req, res, url, params, ctx)]]`.
const routeFiles = await fsp.readdir(ROUTES).catch((e) => {
  if (e.code === "ENOENT") return [];
  throw e;
});
for (const file of routeFiles.filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs")).sort()) {
  const mod = await import(pathToFileURL(path.join(ROUTES, file)).href);
  if (!Array.isArray(mod.routes)) throw new Error(`routes/${file} no exporta routes`);
  routes.push(...mod.routes);
}
const routeCtx = { send, emit, estado, registro, orquestador, obra, dia: () => ({ state, fuentes }) };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    for (const [method, re, handler] of routes) {
      const m = url.pathname.match(re);
      if (m && req.method === method) return await handler(req, res, url, m.slice(1), routeCtx);
    }
    if (url.pathname.startsWith("/api/")) return send(res, 404, { mensaje: "Ruta desconocida" });
    if (req.method !== "GET") return send(res, 405, { mensaje: "Método no permitido" });
    const file = path.join(WEB, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
    if (!file.startsWith(WEB + path.sep)) return send(res, 403, { mensaje: "Fuera de web/" });
    await serveFile(res, file);
  } catch (e) {
    if (e instanceof FuenteInvalida && !res.headersSent) return send(res, 400, { mensaje: e.message });
    console.error(`[server] ${req.method} ${url.pathname}:`, e);
    if (!res.headersSent) send(res, 500, { mensaje: e.message });
  }
});

server.listen(PORT, HOST, () => {
  const { address, family, port } = server.address();
  const host = family === "IPv6" ? `[${address}]` : address;
  console.log(`Recorridos en http://${host}:${port} (DEMO_PACE_MS=${PACE_MS})`);
});
