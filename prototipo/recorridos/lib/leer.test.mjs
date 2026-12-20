import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readWalkthrough } from "./leer.mjs";
import { CACHE_DIR, calls } from "./llm.mjs";

const obra = {
  name: "Obra de prueba",
  today: "2026-12-21",
  fronts: [
    { id: "F01", name: "Acceso", floor: "1", description: "" },
    { id: "F03", name: "Escalera", floor: "1-2", description: "" },
    { id: "F06", name: "Dormitorio 1", floor: "2", description: "" },
    { id: "F09", name: "Oficina 7", floor: "2", description: "" },
  ],
  items: [
    { id: "P01", name: "Retiro revestimiento escalera", front_id: "F03", specialty: "Carpintería", start: "2026-12-14", end: "2026-12-21" },
    { id: "P02", name: "Revestimiento escalera", front_id: "F03", specialty: "Carpintería", start: "2026-12-22", end: "2026-12-24" },
    { id: "P06", name: "Canalización oficina 7", front_id: "F09", specialty: "Electricidad", start: "2026-12-17", end: "2026-12-21" },
  ],
  constraints: [{ id: "R01", item_id: "P02", description: "Madera en obra" }],
};

function walkthrough(n) {
  const dir = mkdtempSync(join(tmpdir(), "leer-test-"));
  const frames = Array.from({ length: n }, (_, i) => ({ t: 2 * i, file: `t${String(i + 1).padStart(3, "0")}.jpg` }));
  for (const f of frames) writeFileSync(join(dir, f.file), `frame ${f.t}`);
  return { id: "rx", date: "2026-12-21", dir, frames };
}

const obs = (o) => ({ item_id: null, constraint_id: null, box: [0.1, 0.1, 0.5, 0.5], observed: "algo", ...o });

/** A fake model: answers each batch with the observations whose frame_t is in it. */
function fakeAsk(observations, privateTs = []) {
  const prompts = [];
  const ask = async ({ agent, prompt, images }) => {
    assert.equal(agent, "video");
    prompts.push(prompt);
    const ts = [...prompt.matchAll(/- t = (\d+) s:/g)].map((m) => Number(m[1]));
    assert.equal(ts.length, images.length);
    return {
      frames: ts.map((t) => ({ t, seen: "", front_id: null, private: privateTs.includes(t) })),
      observations: observations.filter((o) => ts.includes(o.frame_t)),
    };
  };
  return { ask, prompts };
}

test("frames go in batches of 8 and onFrame fires once per batch", async () => {
  const { ask, prompts } = fakeAsk([]);
  const batches = [];
  await readWalkthrough({ walkthrough: walkthrough(10), obra, ask, onFrame: (b) => batches.push(b.frames) });
  assert.equal(prompts.length, 2);
  assert.deepEqual(batches, [[0, 2, 4, 6, 8, 10, 12, 14], [16, 18]]);
});

test("onFrame marks only batches with at least one call and all cache hits as fromCache", async (t) => {
  const callsBefore = calls.length;
  t.after(() => { calls.length = callsBefore; });
  const { ask } = fakeAsk([]);
  const pathsByBatch = [["cache", "api"], ["cache", "cache"], []];
  const fromCache = [];
  await readWalkthrough({
    walkthrough: walkthrough(17), obra,
    ask: async (input) => {
      calls.push(...pathsByBatch.shift().map((path) => ({ path })));
      return ask(input);
    },
    onFrame: (batch) => fromCache.push(batch.fromCache),
  });
  assert.deepEqual(fromCache, [false, true, false]);
});

test("one state per key, from the most confident observation", async () => {
  const { ask } = fakeAsk([
    obs({ frame_t: 0, kind: "partida", front_id: "F03", item_id: "P01", state: "en_curso", confidence: 0.5 }),
    obs({ frame_t: 18, kind: "partida", front_id: "F03", item_id: "P01", state: "terminado", confidence: 0.9 }),
    obs({ frame_t: 2, kind: "partida", front_id: "F03", item_id: "P01", state: "terminado", confidence: 0.7 }),
  ]);
  const states = await readWalkthrough({ walkthrough: walkthrough(10), obra, ask });
  const p01 = states.filter((s) => s.item_id === "P01");
  assert.equal(p01.length, 1);
  assert.equal(p01[0].state, "terminado");
  assert.equal(p01[0].frame_t, 18);
  assert.equal(p01[0].frame, "t010.jpg");
});

test("a private frame is not the highlight when another frame shows the same", async () => {
  const { ask } = fakeAsk([
    obs({ frame_t: 4, kind: "frente", front_id: "F06", state: "terminado", confidence: 0.9, observed: "detalle privado" }),
    obs({ frame_t: 6, kind: "frente", front_id: "F06", state: "terminado", confidence: 0.6, observed: "detalle público" }),
  ], [4]);
  const states = await readWalkthrough({ walkthrough: walkthrough(4), obra, ask });
  const f06 = states.find((s) => s.front_id === "F06");
  assert.equal(f06.frame_t, 6);
  assert.equal(f06.observed, "detalle público");
});

test("a private frame that is the only evidence keeps the state without exposing the frame", async () => {
  const { ask } = fakeAsk([obs({ frame_t: 4, kind: "frente", front_id: "F06", state: "terminado", confidence: 0.9 })], [4]);
  const observations = [];
  const states = await readWalkthrough({
    walkthrough: walkthrough(4), obra, ask,
    onFrame: ({ observaciones }) => observations.push(...observaciones),
  });
  assert.equal(observations[0].observed, "");
  const f06 = states.find((s) => s.front_id === "F06");
  assert.equal(f06.state, "terminado");
  assert.equal(f06.frame, null);
  assert.equal(f06.frame_t, null);
  assert.equal(f06.box, null);
  assert.equal(f06.observed, "");
});

test("the public frame with the chosen state wins over a more confident public frame with a different state", async () => {
  const { ask } = fakeAsk([
    obs({ frame_t: 0, kind: "partida", front_id: "F03", item_id: "P01", state: "terminado", confidence: 0.9 }),
    obs({ frame_t: 2, kind: "partida", front_id: "F03", item_id: "P01", state: "terminado", confidence: 0.6 }),
    obs({ frame_t: 4, kind: "partida", front_id: "F03", item_id: "P01", state: "en_curso", confidence: 0.8, box: [0, 0, 1, 1] }),
  ], [0]);
  const states = await readWalkthrough({ walkthrough: walkthrough(3), obra, ask });
  const p01 = states.find((s) => s.item_id === "P01");
  assert.equal(p01.state, "terminado");
  assert.equal(p01.frame, "t002.jpg");
  assert.equal(p01.frame_t, 2);
  assert.deepEqual(p01.box, [0.1, 0.1, 0.5, 0.5]);
});

test("of two public frames with different states, the evidence matches the chosen state", async () => {
  const { ask } = fakeAsk([
    obs({ frame_t: 0, kind: "partida", item_id: "P01", state: "en_curso", confidence: 0.7 }),
    obs({ frame_t: 2, kind: "partida", item_id: "P01", state: "terminado", confidence: 0.9 }),
  ]);
  const states = await readWalkthrough({ walkthrough: walkthrough(2), obra, ask });
  const p01 = states.find((s) => s.item_id === "P01");
  assert.equal(p01.state, "terminado");
  assert.equal(p01.frame, "t002.jpg");
  assert.equal(p01.frame_t, 2);
});

test("a public frame with a different state is not evidence for a private observation", async () => {
  const { ask } = fakeAsk([
    obs({ frame_t: 0, kind: "partida", item_id: "P01", state: "en_curso", confidence: 0.8 }),
    obs({ frame_t: 2, kind: "partida", item_id: "P01", state: "terminado", confidence: 0.9 }),
  ], [2]);
  const states = await readWalkthrough({ walkthrough: walkthrough(2), obra, ask });
  const p01 = states.find((s) => s.item_id === "P01");
  assert.equal(p01.state, "terminado");
  assert.equal(p01.frame, null);
  assert.equal(p01.frame_t, null);
  assert.equal(p01.box, null);
  assert.equal(p01.observed, "");
});

test("the cached r2 reading does not expose t028.jpg for F06", async () => {
  const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
  const obra = readJson(new URL("../data/obra.json", import.meta.url));
  const ask = async ({ cacheKey }) => readJson(join(CACHE_DIR, `${cacheKey}.json`)).answer;
  const previous_states = await readWalkthrough({
    walkthrough: readJson(new URL("../data/recorridos/r1/meta.json", import.meta.url)),
    obra,
    ask,
  });
  const states = await readWalkthrough({
    walkthrough: readJson(new URL("../data/recorridos/r2/meta.json", import.meta.url)),
    obra,
    previous_states,
    ask,
  });
  const f06 = states.find((s) => s.kind === "frente" && s.front_id === "F06");
  assert.equal(f06.state, "terminado");
  assert.equal(f06.frame, null);
  assert.equal(f06.frame_t, null);
  assert.equal(f06.box, null);
});

test("fresh r1 and r2 replay from cache without publishing private observation text", async (t) => {
  const oldMode = process.env.LLM_MODE;
  const oldCalls = calls.length;
  process.env.LLM_MODE = "cache";
  t.after(() => {
    if (oldMode === undefined) delete process.env.LLM_MODE;
    else process.env.LLM_MODE = oldMode;
    calls.length = oldCalls;
  });
  const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
  const obra = readJson("../data/obra.json");
  const read = (id, previous_states) => readWalkthrough({
    obra, previous_states,
    walkthrough: readJson(`../data/recorridos/${id}/meta.json`),
    onFrame({ cuadros, observaciones }) {
      const privateTs = new Set(cuadros.filter((f) => f.private).map((f) => f.t));
      for (const o of observaciones.filter((o) => privateTs.has(o.frame_t))) {
        assert.equal(o.observed, "");
        assert.ok(!Object.hasOwn(o, "_prompt_observed"));
      }
    },
  });
  const r1 = await read("r1");
  const r2 = await read("r2", r1);
  for (const states of [r1, r2]) {
    const privateOnly = states.filter((s) => s.state !== "no_visto" && s.frame === null);
    assert.ok(privateOnly.length > 0);
    for (const state of privateOnly) {
      assert.equal(state.observed, "");
      assert.ok(!Object.hasOwn(state, "_prompt_observed"));
    }
  }
  const replayCalls = calls.slice(oldCalls);
  assert.ok(replayCalls.length > 0);
  assert.ok(replayCalls.every(({ path }) => path === "cache"));
});

test("active partidas never seen and fronts without rows become no_visto", async () => {
  const { ask } = fakeAsk([obs({ frame_t: 0, kind: "partida", front_id: "F03", item_id: "P01", state: "terminado", confidence: 0.9 })]);
  const states = await readWalkthrough({ walkthrough: walkthrough(2), obra, ask });
  const unseen = states.filter((s) => s.state === "no_visto").map((s) => [s.kind, s.front_id, s.item_id]);
  assert.deepEqual(unseen, [["partida", "F09", "P06"], ["frente", "F01", null], ["frente", "F06", null]]);
  assert.ok(!states.some((s) => s.item_id === "P02"), "P02 starts tomorrow: not expected today");
});

test("unknown ids and states that do not fit the kind are dropped; partida front comes from the programa", async () => {
  const { ask } = fakeAsk([
    obs({ frame_t: 0, kind: "partida", front_id: "F01", item_id: "P01", state: "terminado", confidence: 0.8 }),
    obs({ frame_t: 0, kind: "partida", front_id: "F03", item_id: "P99", state: "terminado", confidence: 0.8 }),
    obs({ frame_t: 0, kind: "restriccion", front_id: "F01", constraint_id: "R01", state: "terminado", confidence: 0.8 }),
    obs({ frame_t: 0, kind: "restriccion", front_id: "F01", constraint_id: "R01", state: "cumplida", confidence: 0.8, box: [0.8, 0.8, 0.5, 0.5] }),
    obs({ frame_t: 99, kind: "frente", front_id: "F01", state: "terminado", confidence: 0.8 }),
  ]);
  const states = await readWalkthrough({ walkthrough: walkthrough(2), obra, ask });
  const seen = states.filter((s) => s.state !== "no_visto");
  assert.deepEqual(seen.map((s) => [s.kind, s.front_id, s.item_id, s.constraint_id, s.state]), [
    ["partida", "F03", "P01", null, "terminado"],
    ["restriccion", "F01", "P02", "R01", "cumplida"],
  ]);
  assert.deepEqual(seen[1].box, [0.8, 0.8, 0.2, 0.2]);
});

test("previous states reach the prompt, without the unseen ones", async () => {
  const { ask, prompts } = fakeAsk([]);
  const previous_states = [
    { kind: "partida", front_id: "F03", item_id: "P01", constraint_id: null, state: "sin_empezar", observed: "Peldaños con revestimiento" },
    { kind: "partida", front_id: "F09", item_id: "P06", constraint_id: null, state: "no_visto", observed: "No se ve" },
  ];
  await readWalkthrough({ walkthrough: walkthrough(2), obra, ask, previous_states });
  assert.match(prompts[0], /partida F03 P01: sin_empezar\. Peldaños con revestimiento/);
  assert.doesNotMatch(prompts[0], /No se ve/);
});
