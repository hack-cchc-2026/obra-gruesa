// Runs the desperfectos detection over the demo set (or the given images) and prints the result as JSON.
// Usage: node scripts/desperfectos.mjs   |   node scripts/desperfectos.mjs foto.jpg otra.jpg
// LLM_MODE=cache replays from data/cache/ with no model call.
import { resolve } from "node:path";
import { calls } from "../lib/llm.mjs";
import { DEMO, detectarDesperfectos } from "../lib/desperfectos.mjs";

const args = process.argv.slice(2);
const frames = args.length ? args.map((p) => ({ path: resolve(p), frame_t: 0 })) : DEMO;
const started = Date.now();
const hallazgos = await detectarDesperfectos({ frames }).catch((err) => {
  console.error(err.message);
  process.exit(1);
});
console.log(JSON.stringify(hallazgos, null, 2));
const live = calls.filter((c) => c.path !== "cache");
const cost = live.reduce((sum, c) => sum + (c.cost_usd || 0), 0);
console.error(`${hallazgos.length} hallazgos en ${frames.length} cuadros; ${live.length} llamadas en vivo, `
  + `${calls.length - live.length} desde la caché; ${((Date.now() - started) / 1000).toFixed(1)} s; US$ ${cost.toFixed(4)}`);
