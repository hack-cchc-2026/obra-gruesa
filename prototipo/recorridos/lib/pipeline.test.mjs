import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModules, runPipeline } from "./pipeline.mjs";

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const readJson = async (f) => JSON.parse(await fs.readFile(path.join(DATA, f), "utf8"));

test("the pipeline emits the SSE events of the spec in order, one frames.extraido per frame", async () => {
  const walkthrough = await readJson("recorridos/r2/meta.json");
  const obra = await readJson("obra.json");
  const { modules, sources } = await loadModules({ forceFixtures: true });
  const events = [];
  await runPipeline({ walkthrough, framesDir: path.join(DATA, "recorridos/r2/frames"), obra, emit: (e, d) => events.push([e, d]), paceMs: 0, modules, sources });

  const names = events.map(([e]) => e).filter((e, i, a) => e !== a[i - 1]);
  assert.deepEqual(names, ["recorrido.creado", "frames.extraido", "lectura.lote", "lectura.listo", "comparacion.listo", "plan.propuesto", "manana.listo"]);
  assert.equal(events.filter(([e]) => e === "frames.extraido").length, walkthrough.frames.length);
  const batches = events.filter(([e]) => e === "lectura.lote").map(([, d]) => d.frames.length);
  assert.ok(batches.every((n) => n <= 8));
  assert.equal(batches.reduce((a, b) => a + b, 0), walkthrough.frames.length);
});

test("comparison, plan and tomorrow events identify fixture output as simulated", async () => {
  const walkthrough = await readJson("recorridos/r2/meta.json");
  const obra = await readJson("obra.json");
  const { modules, sources } = await loadModules({ forceFixtures: true });
  const events = new Map();
  await runPipeline({ walkthrough, framesDir: path.join(DATA, "recorridos/r2/frames"), obra, emit: (e, d) => events.set(e, d), paceMs: 0, modules, sources });

  for (const name of ["comparacion.listo", "plan.propuesto", "manana.listo"]) {
    assert.equal(events.get(name)?.simulado, true, name);
  }
});

test("a missing frame stops the run with an error event instead of a silent gap", async () => {
  const walkthrough = { ...(await readJson("recorridos/r2/meta.json")), frames: [{ t: 0, file: "t999.jpg" }] };
  const { modules, sources } = await loadModules({ forceFixtures: true });
  const events = [];
  await assert.rejects(runPipeline({ walkthrough, framesDir: path.join(DATA, "recorridos/r2/frames"), obra: {}, emit: (e, d) => events.push([e, d]), paceMs: 0, modules, sources }));
  assert.equal(events.at(-1)[0], "error");
});
