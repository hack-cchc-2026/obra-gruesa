import assert from "node:assert/strict";
import { test } from "node:test";
import { acceptedRecord, cleanDecisions } from "./aceptar.mjs";

test("only known decisions on plain card ids are kept", () => {
  assert.deepEqual(cleanDecisions({
    "fuentes-P06": "aceptado", C05: "rechazado", C11: "por_revisar",
    C12: "borrar", "../x": "aceptado", C13: null,
  }), { "fuentes-P06": "aceptado", C05: "rechazado", C11: "por_revisar" });
  assert.deepEqual(cleanDecisions(null), {});
  assert.deepEqual(cleanDecisions(["aceptado"]), {});
});

test("the accepted record keeps the agent's plan, the OT's decisions and the plan it accepted", () => {
  const state = { run: { id: "sub-1" }, plan_update: { items: [{ id: "P06", mark: "sin_evidencia" }] }, changes: [{ id: "C14" }] };
  const plan = { items: [{ id: "P06", mark: "cumplido", report_id: "fuentes-P06" }], constraints: [], unplanned: [] };
  const record = acceptedRecord({
    state, now: new Date("2026-12-21T21:00:00Z"),
    body: { decisiones: { "fuentes-P06": "aceptado" }, plan_aceptado: plan },
  });
  assert.equal(record.accepted_at, "2026-12-21T21:00:00.000Z");
  assert.equal(record.walkthrough_id, "sub-1");
  assert.deepEqual(record.decisiones, { "fuentes-P06": "aceptado" });
  assert.equal(record.plan_update.items[0].mark, "sin_evidencia");
  assert.equal(record.plan_aceptado.items[0].mark, "cumplido");
  assert.equal(acceptedRecord({ state, body: { plan_aceptado: "x" } }).plan_aceptado, null);
  assert.deepEqual(acceptedRecord({ state }).decisiones, {});
});
