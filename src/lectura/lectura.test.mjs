// Runs on cached answers only (src/lectura/cache/), so CI needs no model.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSeed } from "../store/seed.mjs";
import { ask, LlmUnavailable } from "./llm.mjs";
import { ASK_BELOW, normalizePhoto } from "./fotos.mjs";
import { proposeCause, readMessage } from "./texto.mjs";

process.env.LLM_MODE = "cache";
const state = buildSeed();

async function sceneUpdates() {
  const out = {};
  for (const message of state.messages) out[message.id] = await readMessage({ message, state });
  return out;
}

test("cache mode never calls a model on a miss", async () => {
  await assert.rejects(
    ask({ system: "x", prompt: "y", schema: { type: "object" }, cacheKey: "no-existe" }),
    LlmUnavailable,
  );
});

test("every scene message has a cached reading with valid fronts and partidas", async () => {
  const updates = await sceneUpdates();
  const fronts = new Set(state.fronts.map((f) => f.id));
  const items = new Set(state.program_reference.map((i) => i.id));
  assert.equal(Object.keys(updates).length, 16);
  for (const [id, rows] of Object.entries(updates)) {
    assert.ok(rows.length >= 1, `${id} has no novedad`);
    for (const u of rows) {
      assert.ok(u.front_id === null || fronts.has(u.front_id), `${id} front ${u.front_id}`);
      assert.ok(u.item_id === null || items.has(u.item_id), `${id} item ${u.item_id}`);
      if (u.source_kind === "seen") assert.equal(u.question !== null, u.confidence < ASK_BELOW, `${id} question vs confidence`);
    }
  }
});

test("the pintura audio becomes a posible adicional of 2 people × 4.5 h = 9 HH", async () => {
  const [u] = await readMessage({ message: state.messages.find((m) => m.id === "M16"), state });
  assert.equal(u.role, "adicional");
  assert.equal(u.source_kind, "heard");
  assert.deepEqual(u.extra, { people: 2, hours: 4.5, hh: 9 });
});

test("the missing junction boxes are a problema of the oficina 7 canalización", async () => {
  const [u] = await readMessage({ message: state.messages.find((m) => m.id === "M11"), state });
  assert.equal(u.role, "problema");
  assert.equal(u.front_id, "F09");
  assert.equal(u.item_id, "P06");
});

test("missing material is proposed as causa materiales", async () => {
  const r = await proposeCause({ item: null, evidence: ["faltaron cajas de derivación"] });
  assert.equal(r.category, "materiales");
});

test("a low-confidence photo always carries a question and a confident one never does", () => {
  const fronts = [{ id: "F08", name: "Dormitorio 3" }];
  const low = normalizePhoto({ front_id: "F08", item_id: null, role: "contexto", what_happened: "", confidence: 0.4, question: null }, fronts, []);
  assert.match(low.question, /dormitorio 3/);
  const high = normalizePhoto({ front_id: "F08", item_id: "P99", role: "contexto", what_happened: "", confidence: 0.9, question: "¿?" }, fronts, []);
  assert.equal(high.question, null);
  assert.equal(high.item_id, null);
});
