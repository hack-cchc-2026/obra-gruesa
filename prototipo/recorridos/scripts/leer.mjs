// Reads one recorrido with the model and saves its front_states and the model calls to data/lectura/.
// Usage: node scripts/leer.mjs r1   |   node scripts/leer.mjs r2 --anterior r1
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { calls } from "../lib/llm.mjs";
import { readWalkthrough } from "../lib/leer.mjs";

const DATA = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const OUT = join(DATA, "lectura");
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));

const [id, flag, previousId] = process.argv.slice(2);
if (!id) throw new Error("Falta el recorrido: node scripts/leer.mjs r1 [--anterior r1]");
const walkthrough = readJson(join(DATA, "recorridos", id, "meta.json"));
const obra = readJson(join(DATA, "obra.json"));
const read = (input) => readWalkthrough({ obra, ...input }).catch((err) => {
  console.error(err.message);
  process.exit(1);
});
let previous_states = [];
if (flag === "--anterior") {
  const file = join(OUT, `front_states.${previousId}.json`);
  if (!existsSync(file)) throw new Error(`Falta la lectura de ${previousId}: corre primero node scripts/leer.mjs ${previousId}`);
  previous_states = readJson(file);
  if (previousId === "r1" && previous_states.some((s) => s.state !== "no_visto" && s.frame === null && s.observed === "")) {
    const previous = readJson(join(DATA, "recorridos", previousId, "meta.json"));
    previous_states = await read({ walkthrough: previous });
  }
}

const started = Date.now();
const callsBefore = calls.length;
const states = await read({
  walkthrough, previous_states,
  onFrame: ({ frames, observaciones }) => {
    console.log(`lote t=${frames[0]}..${frames.at(-1)} s: ${observaciones.length} observaciones`);
  },
});
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, `front_states.${id}.json`), JSON.stringify(states, null, 2) + "\n");
writeFileSync(join(OUT, `llamadas.${id}.json`), JSON.stringify({ ms: Date.now() - started, calls: calls.slice(callsBefore) }, null, 2) + "\n");
console.log(`${states.length} estados en data/lectura/front_states.${id}.json`);
