// Measures the video agent live on a short clip: time to the first read batch and to the delivered
// observations, model cost, and state accuracy against the hand labels of r2.
// Usage: node scripts/medir-en-vivo.mjs [video] [--desde 36] [--segundos 28] [--tope 1]
// The clip and its frames go to a temp folder outside the repo. The model answers land in data/cache/.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { procesar } from "../lib/agentes/video.mjs";
import { BATCH_SIZE, stateKey } from "../lib/leer.mjs";
import { ask as llmAsk, calls } from "../lib/llm.mjs";
import { changes as labelChanges, stateAccuracy } from "./eval.mjs";

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const FRAME_STEP_S = 2;
const MARGIN = 1.5;

/** Upper bound of the cost of reading `segundos` of video: the priciest past batch × batches × margin. */
export function estimateCost(segundos, pastCalls) {
  const costs = pastCalls.map((c) => (c.path === "cache" ? c.original : c)?.cost_usd).filter(Number.isFinite);
  if (!costs.length) throw new Error("No hay costos de lecturas anteriores para estimar el gasto.");
  const perBatch = Math.max(...costs) * MARGIN;
  const batches = Math.ceil(Math.ceil(segundos / FRAME_STEP_S) / BATCH_SIZE);
  return { perBatch, batches, total: perBatch * batches };
}

/** Wraps ask() so no call starts once the spent cost plus one more batch would pass the cap. A call without a reported cost counts as a full batch. */
export function cappedAsk({ ask, calls, tope, perBatch }) {
  return async (args) => {
    if (!Number.isFinite(tope) || !Number.isFinite(perBatch)) throw new Error("El tope y el costo por lote deben ser finitos.");
    const spent = calls.reduce((a, c) => a + (c.path === "cache" ? 0 : Number.isFinite(c.cost_usd) ? c.cost_usd : perBatch), 0);
    if (spent + perBatch > tope) throw new Error(`Corto: llevo USD ${spent.toFixed(3)} y otra llamada podría pasar el tope de USD ${tope}.`);
    return ask(args);
  };
}

/** Labeled r2 keys whose frame falls inside the clip, and the labeled r1 → r2 changes among them. */
export function labelsInClip({ labelsR1, labelsR2, desde, segundos }) {
  const inside = labelsR2.filter((l) => l.frame_t != null && l.frame_t >= desde && l.frame_t < desde + segundos);
  const keys = new Set(inside.map(stateKey));
  const expected = new Map([...labelChanges(labelsR1, labelsR2)].filter(([k]) => keys.has(k)));
  return { inside, expected };
}

export function measuredCost(live) {
  if (live.some((c) => !Number.isFinite(c.cost_usd))) return "desconocido";
  return `USD ${live.reduce((sum, c) => sum + c.cost_usd, 0).toFixed(3)}`;
}

function args(argv) {
  const opts = { video: path.join(os.homedir(), "data/cchc-hackathon/obra-clorinda/videos/video-2-recibido-2026-12-19-1135.mp4"), desde: 36, segundos: 28, tope: 1 };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (!flag.startsWith("--")) {
      opts.video = flag;
      continue;
    }
    if (!["--desde", "--segundos", "--tope"].includes(flag)) throw new Error(`Opción desconocida: ${flag}`);
    const raw = argv[++i];
    const value = Number(raw);
    if (!raw?.trim() || !Number.isFinite(value) || value < 0 || (flag === "--segundos" && value === 0)) {
      throw new Error(`Valor inválido para ${flag}. Usa un número ${flag === "--segundos" ? "positivo" : "no negativo"} con punto decimal.`);
    }
    opts[flag.slice(2)] = value;
  }
  return opts;
}

async function main() {
  const { video, desde, segundos, tope } = args(process.argv.slice(2));
  const past = ["r1", "r2"].flatMap((id) => readJson(path.join(DATA, "lectura", `llamadas.${id}.json`)).calls);
  const estimate = estimateCost(segundos, past);
  console.log(`Estimación: ${estimate.batches} llamadas × USD ${estimate.perBatch.toFixed(3)} = USD ${estimate.total.toFixed(3)} (tope USD ${tope}).`);
  if (estimate.total > tope) {
    console.error("La estimación pasa el tope: no llamo al modelo.");
    process.exit(1);
  }

  const dir = mkdtempSync(path.join(os.tmpdir(), "medir-video-"));
  const clip = path.join(dir, "clip.mp4");
  const cut = spawnSync("ffmpeg", ["-v", "error", "-y", "-ss", String(desde), "-t", String(segundos), "-i", video, "-an", "-c:v", "libx264", "-crf", "20", clip]);
  if (cut.status !== 0) throw new Error(`ffmpeg no pudo cortar el clip: ${String(cut.stderr).trim()}`);

  const obra = readJson(path.join(DATA, "obra.json"));
  const started = performance.now();
  const marks = [];
  const result = await procesar(
    { archivo: clip, nombre: `clip ${desde}-${desde + segundos} s`, id: "clip", cuadros_dir: path.join(dir, "frames") },
    {
      obra,
      ask: cappedAsk({ ask: llmAsk, calls, tope, perBatch: estimate.perBatch }),
      paso: (texto) => {
        const s = (performance.now() - started) / 1000;
        marks.push({ s, texto });
        console.log(`${s.toFixed(1).padStart(6)} s  ${texto}`);
      },
    },
  );
  const total = (performance.now() - started) / 1000;

  const live = calls.filter((c) => c.path !== "cache");
  const firstBatch = marks.find((m) => m.texto.startsWith("Leí"));
  const labelsR1 = readJson(path.join(DATA, "fixtures", "front_states.r1.json"));
  const labelsR2 = readJson(path.join(DATA, "fixtures", "front_states.r2.json"));
  const { inside, expected } = labelsInClip({ labelsR1, labelsR2, desde, segundos });
  const acc = stateAccuracy(result.lectura.front_states, inside);
  const predicted = new Map(result.lectura.changes.filter((c) => c.from !== c.to && c.from !== "no_visto" && c.to !== "no_visto").map((c) => [stateKey(c), c]));
  const hits = [...expected.keys()].filter((k) => predicted.get(k)?.to === expected.get(k).to);

  console.log("\n| Medida | Valor |\n|---|---|");
  console.log(`| Clip | ${desde} a ${desde + segundos} s del video, ${Math.ceil(segundos / FRAME_STEP_S)} cuadros |`);
  console.log(`| Llamadas al modelo | ${live.length} nuevas (${[...new Set(live.map((c) => `${c.path} ${c.model}`))].join(", ") || "ninguna: todo salió de la caché"}), ${calls.length - live.length} desde la caché |`);
  console.log(`| Tiempo hasta el primer lote leído | ${firstBatch ? `${firstBatch.s.toFixed(1)} s` : "sin dato"} |`);
  console.log(`| Tiempo hasta las observaciones | ${total.toFixed(1)} s |`);
  console.log(`| Costo medido | ${measuredCost(live)} (estimado USD ${estimate.total.toFixed(3)}) |`);
  console.log(`| Acierto de estado (claves etiquetadas en el clip) | ${acc.correct} de ${acc.total} |`);
  console.log(`| Cambios r1 → r2 etiquetados en el clip y acertados | ${hits.length} de ${expected.size} |`);
  console.log(`| Observaciones entregadas | ${result.observaciones.length} |`);
  console.log("\n| Clave | Etiqueta | Clip |\n|---|---|---|");
  for (const r of acc.rows) console.log(`| ${r.key.split("|").filter((x) => x && x !== "null").join(" · ")} | ${r.expected} | ${r.read ?? "falta"}${r.ok ? " ✓" : " ✗"} |`);
  console.log(`\nCachés nuevas en data/cache/: ${live.map((c) => c.cacheKey).join(", ") || "ninguna"}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
