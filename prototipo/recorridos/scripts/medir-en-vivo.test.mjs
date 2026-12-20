import { test } from "node:test";
import assert from "node:assert/strict";
import { cappedAsk, estimateCost, labelsInClip } from "./medir-en-vivo.mjs";

test("the estimate uses the priciest past batch, original costs of cached calls included", () => {
  const past = [{ path: "cache", cost_usd: 0, original: { cost_usd: 0.08 } }, { path: "cli", cost_usd: 0.1 }];
  const e = estimateCost(28, past);
  assert.equal(e.batches, 2);
  assert.ok(Math.abs(e.total - 0.3) < 1e-9);
});

test("no model call starts once one more batch could pass the cap", async () => {
  const calls = [{ path: "cli", cost_usd: 0.7 }];
  let asked = 0;
  const ask = cappedAsk({ ask: async () => ++asked, calls, tope: 1, perBatch: 0.2 });
  await ask({});
  calls.push({ path: "cli", cost_usd: 0.15 });
  await assert.rejects(ask({}), /tope/);
  assert.equal(asked, 1);
});

test("a live call without a reported cost counts as a full batch against the cap", async () => {
  const calls = [{ path: "cli", cost_usd: null }, { path: "cache", cost_usd: 0 }];
  const ask = cappedAsk({ ask: async () => "ok", calls, tope: 0.5, perBatch: 0.3 });
  await assert.rejects(ask({}), /tope/);
});

test("only labels whose frame falls inside the clip count, with their r1 to r2 changes", () => {
  const l = (front_id, state, frame_t) => ({ kind: "partida", front_id, item_id: `P-${front_id}`, constraint_id: null, state, frame_t });
  const labelsR1 = [l("F03", "sin_empezar", 30), l("F05", "sin_empezar", 60)];
  const labelsR2 = [l("F03", "terminado", 38), l("F05", "terminado", 72)];
  const { inside, expected } = labelsInClip({ labelsR1, labelsR2, desde: 36, segundos: 28 });
  assert.deepEqual(inside.map((x) => x.front_id), ["F03"]);
  assert.equal(expected.size, 1);
});
