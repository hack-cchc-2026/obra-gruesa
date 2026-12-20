// Fills data/cache/ with the orchestrator's answers for the Clorinda example, in the two orders the
// demo allows: sources then walkthrough, and walkthrough then sources. Needs a model (ANTHROPIC_API_KEY
// or the `claude` CLI); answers already cached are reused. Run: node scripts/cache-orquestador.mjs
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const server = spawn(process.execPath, [fileURLToPath(new URL("../server.mjs", import.meta.url))], {
  env: { ...process.env, PORT: "0", DEMO_PACE_MS: "0", LLM_MODE: process.env.LLM_MODE ?? "" },
  stdio: ["ignore", "pipe", "inherit"],
});
let base;
for await (const line of createInterface({ input: server.stdout })) {
  const m = line.match(/^Recorridos en (\S+)/);
  if (m) { base = m[1]; break; }
}
if (!base) throw new Error("El servidor no arrancó");

const post = (p) => fetch(base + p, { method: "POST" }).then((r) => { if (!r.ok) throw new Error(`${p}: ${r.status}`); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function settle() {
  for (;;) {
    await sleep(1000);
    const estado = await fetch(base + "/api/estado").then((r) => r.json());
    const v = await fetch(base + "/api/revisiones").then((r) => r.json());
    if (!estado.en_proceso && v.pendientes === 0) return v;
  }
}
const recorrido = async () => { await post("/api/recorridos/ejemplo"); await settle(); };
const fuentes = async () => { await post("/api/fuentes/ejemplo"); await settle(); };

try {
  for (const [name, steps] of [["fuentes y recorrido", [fuentes, recorrido]], ["recorrido y fuentes", [recorrido, fuentes]]]) {
    await post("/api/reiniciar");
    for (const step of steps) await step();
    const v = await settle();
    const by = Object.groupBy(v.revisiones, (r) => r.razonamiento);
    console.log(`${name}: ${v.revisiones.length} revisiones (${Object.entries(by).map(([k, l]) => `${k} ${l.length}`).join(", ")}), ${v.cruces.length} cruces`);
  }
} finally {
  server.kill();
}
