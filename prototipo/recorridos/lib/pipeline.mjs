// Runs one walkthrough through frames → leer → comparar → aplicar → mañana and emits the SSE events
// of SPEC.md in order. Each stage uses its real module from lib/ when the file exists; otherwise a
// stand-in that returns the hand-made expected output in data/fixtures/.
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { extractFrames } from "./frames.mjs";
import { LlmUnavailable } from "./llm.mjs";

const LIB = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(LIB, "..", "data");
const BATCH_SIZE = 8;

const readJson = async (file) => JSON.parse(await fs.readFile(file, "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fixture = (name) => readJson(path.join(DATA, "fixtures", name));

export async function findCachedWalkthrough(video, walkthroughs) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(video)) hash.update(chunk);
  const digest = hash.digest("hex");
  return walkthroughs.find(({ sha256 }) => sha256 === digest);
}

// Stand-ins: they return the fixtures, re-pointed at the walkthrough being read, so the server and
// the page run before the real modules land.
const STAND_INS = {
  async readWalkthrough({ walkthrough, cachedWalkthrough, onFrame }) {
    const expected = await fixture("front_states.r2.json");
    const fixtureId = cachedWalkthrough?.id ?? walkthrough.id;
    const publicEvidence = ["r1", "r2"].includes(fixtureId) && walkthrough.dir === path.join(DATA, "recorridos", fixtureId, "frames")
      ? await readJson(path.join(DATA, "lectura", `front_states.${fixtureId}.json`))
      : [];
    const publicFiles = new Set(publicEvidence.filter((s) => s.frame).map((s) => s.frame));
    const times = walkthrough.frames.map((f) => f.t);
    for (let i = 0; i < times.length; i += BATCH_SIZE) {
      const batch = times.slice(i, i + BATCH_SIZE);
      const observaciones = expected
        .filter((s) => s.frame_t !== null && batch.includes(s.frame_t))
        .map(({ frame_t, kind, front_id, item_id, constraint_id, state, observed, box, confidence }) => ({ frame_t, kind, front_id, item_id, constraint_id, state, observed, box, confidence }));
      const cuadros = walkthrough.frames.slice(i, i + BATCH_SIZE)
        .filter((f) => publicFiles.has(f.file))
        .map(({ t }) => ({ t, private: false }));
      await onFrame({ frames: batch, observaciones, cuadros });
    }
    return expected.map((s) => ({ ...s, id: s.id.replace(/^r2/, walkthrough.id), walkthrough_id: walkthrough.id }));
  },
  async compareWalkthroughs(before, after) {
    const afterId = after[0]?.walkthrough_id;
    return (await fixture("changes.json")).map((c) => (c.after ? { ...c, after: { ...c.after, walkthrough_id: afterId } } : c));
  },
  applyToPlan: () => fixture("plan_update.json"),
  tomorrowRisks: () => fixture("manana.json"),
};

const STAGES = [
  ["leer.mjs", "readWalkthrough"],
  ["comparar.mjs", "compareWalkthroughs"],
  ["aplicar.mjs", "applyToPlan"],
  ["manana.mjs", "tomorrowRisks"],
];

/** Loads each real module if present. Set RECORRIDOS_FIXTURES=1 to force every stand-in. */
export async function loadModules({ forceFixtures = process.env.RECORRIDOS_FIXTURES === "1" } = {}) {
  const modules = {};
  const sources = {};
  for (const [file, fn] of STAGES) {
    const full = path.join(LIB, file);
    const present = !forceFixtures && (await fs.stat(full).then(() => true, () => false));
    modules[fn] = present ? (await import(pathToFileURL(full).href))[fn] : STAND_INS[fn];
    if (typeof modules[fn] !== "function") throw new Error(`lib/${file} no exporta ${fn}`);
    sources[file] = present ? "real" : "fixtures";
  }
  return { modules, sources };
}

/** Front states of the previous walkthrough (r1): the real reading when leer.mjs is present. */
async function previousStates({ modules, sources, obra }) {
  if (sources["leer.mjs"] !== "real") return fixture("front_states.r1.json");
  const r1 = await readJson(path.join(DATA, "recorridos", "r1", "meta.json"));
  return modules.readWalkthrough({ walkthrough: r1, obra, previous_states: [], onFrame: () => {} });
}

/**
 * Runs the pipeline. Uploaded `video` is always cut into `outDir`. When `cachedWalkthrough` is
 * set, the reader uses that walkthrough's metadata and its existing frames in `framesDir`.
 * The real reader reports `fromCache: true` in onFrame only if all model calls for that batch hit cache.
 * `emit(event, data)` receives every SSE event. `paceMs` spaces events out so a cached reading still
 * looks alive: a frame waits at least paceMs/5 and a reading batch at least 4 × paceMs.
 */
export async function runPipeline({ walkthrough, video, framesDir, outDir, cachedWalkthrough, obra, emit, paceMs, modules, sources }) {
  const framePace = paceMs / 5;
  const batchPace = paceMs * 4;
  const simulation = (file) => sources[file] === "fixtures" ? { simulado: true } : {};
  try {
    emit("recorrido.creado", { id: walkthrough.id, label: walkthrough.label, date: walkthrough.date, file: walkthrough.file });

    let last = Date.now();
    const onExtracted = async (frame, total) => {
      const wait = framePace - (Date.now() - last);
      if (wait > 0) await sleep(wait);
      last = Date.now();
      emit("frames.extraido", { ...frame, total });
    };
    let frames;
    if (video) {
      frames = await extractFrames(video, outDir, { onFrame: onExtracted });
    } else {
      frames = walkthrough.frames;
      for (const f of frames) {
        await fs.access(path.join(framesDir, f.file));
        await onExtracted(f, frames.length);
      }
    }
    walkthrough.frames = frames;

    const before = await previousStates({ modules, sources, obra });
    const reading = {
      ...walkthrough,
      dir: framesDir ?? outDir,
      date: cachedWalkthrough?.date ?? walkthrough.date,
      frames: cachedWalkthrough?.frames ?? frames,
    };
    let batchStart = Date.now();
    let aviso;
    const after = await modules.readWalkthrough({
      walkthrough: reading,
      cachedWalkthrough,
      obra,
      previous_states: cachedWalkthrough?.id === "r1" ? [] : before,
      onFrame: async ({ frames: batch, observaciones, cuadros = [], fromCache }) => {
        const wait = batchPace - (Date.now() - batchStart);
        if (wait > 0) await sleep(wait);
        emit("lectura.lote", {
          frames: batch, observaciones, cuadros: cuadros.map(({ t, private: isPrivate }) => ({ t, private: isPrivate })),
          desde_cache: sources["leer.mjs"] === "real" && fromCache === true,
        });
        batchStart = Date.now();
      },
    }).catch((error) => {
      if (!video || cachedWalkthrough || !(error instanceof LlmUnavailable)) throw error;
      aviso = "Video recibido y disponible para revisión manual; no hubo lectura automática.";
      return [];
    });
    emit("lectura.listo", { front_states: after, ...(aviso && { aviso }) });

    await sleep(paceMs);
    const changes = await modules.compareWalkthroughs(before, after);
    emit("comparacion.listo", { changes, ...simulation("comparar.mjs") });

    await sleep(paceMs);
    const plan_update = await modules.applyToPlan({ obra, changes });
    emit("plan.propuesto", { plan_update, ...simulation("aplicar.mjs") });

    await sleep(paceMs);
    const manana = await modules.tomorrowRisks({ obra, changes, plan_update });
    emit("manana.listo", { manana, ...simulation("manana.mjs") });
    return { front_states: after, changes, plan_update, manana };
  } catch (e) {
    emit("error", { mensaje: e.message });
    throw e;
  }
}
