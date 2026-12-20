import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { tomorrowPlan } from "./web/manana.js";
import { reviewedRisks, tomorrowRisks } from "./lib/manana.mjs";

const data = (name) => JSON.parse(readFileSync(new URL(`./data/${name}.json`, import.meta.url)));
const obra = data("obra");
const plan = data("fixtures/plan_update");
const risks = tomorrowRisks({ obra, changes: data("fixtures/changes"), plan_update: plan });

test("only tomorrow's window is planned, including both endpoints and access warnings", () => {
  const { recommended, blocked } = tomorrowPlan(obra, plan, {}, risks);
  assert.deepEqual(recommended.map(({ item }) => item.id), ["P02", "P03", "P04", "P05"]);
  assert.ok(recommended.every((row) => row.coordination.length));
  assert.deepEqual(blocked.map(({ item }) => item.id), ["P07"]);
  assert.equal(blocked[0].blockers.length, 2);
});

test("a WhatsApp blocker keeps an otherwise ready partida out of the recommendations", () => {
  const item = { id: "P01", name: "Tabique", start: obra.tomorrow, end: obra.tomorrow, responsible_id: "A06" };
  const project = { tomorrow: obra.tomorrow, items: [item], constraints: [], commitments: [], fronts: [] };
  const plan_update = { items: [], constraints: [] };
  const source = { item_id: item.id, dice: "bloqueado", fuente_id: "wsp-1", texto: "Faltan placas." };
  const withoutReport = tomorrowRisks({ obra: project, changes: [], plan_update });
  assert.equal(tomorrowPlan(project, plan_update, {}, withoutReport).recommended[0].item.id, item.id);
  const withReport = tomorrowRisks({ obra: project, changes: [], plan_update, observaciones: [source] });
  assert.equal(withReport[0].status, "en_riesgo");
  const { recommended, blocked } = tomorrowPlan(project, plan_update, {}, withReport);
  assert.deepEqual(recommended, []);
  assert.deepEqual(blocked.map((row) => [row.item.id, row.blockers]), [[item.id, ["WhatsApp: «Faltan placas.»"]]]);
});

test("an accepted report clears the predecessor but only an accepted release clears the protocol", () => {
  const updated = {
    items: [{ id: "P06", report_id: "report", seen_state: "terminado" }],
    constraints: [{ id: "R07", status: "liberada", evidence_change_id: "release" }],
  };
  const evaluate = (decisions) => tomorrowPlan(obra, updated, decisions, risks);
  for (const report of [undefined, "rechazado", "por_revisar"]) {
    assert.equal(evaluate({ report }).blocked[0].blockers.length, 2);
  }
  const partial = evaluate({ report: "aceptado", release: "por_revisar" });
  assert.equal(partial.blocked[0].blockers.length, 1);
  assert.ok(partial.blocked[0].blockers[0].includes(obra.constraints.find((c) => c.id === "R07").description));
  assert.equal(evaluate({ report: "aceptado", release: "aceptado" }).blocked.length, 0);
});

test("recomputing risks after a rejected reading keeps the live WhatsApp blocker", () => {
  const item = { id: "P01", name: "Tabique", start: obra.tomorrow, end: obra.tomorrow, responsible_id: "A06" };
  const project = { tomorrow: obra.tomorrow, items: [item], constraints: [], commitments: [], fronts: [] };
  const plan = { items: [{ id: item.id, evidence_change_ids: ["C01"] }], constraints: [] };
  const observaciones = [{ item_id: item.id, dice: "bloqueado", fuente_id: "wsp-1", texto: "Falta la marcación.", faltan_marcaciones: true }];
  const risks = tomorrowRisks({ obra: project, changes: [], plan_update: plan, observaciones });
  const revised = reviewedRisks({ obra: project, plan, risks, decisions: { C01: "rechazado" }, observaciones });
  assert.deepEqual(revised, risks);
  assert.match(revised[0].follow[0].text, /completar la tarja/);
  assert.equal(reviewedRisks({ obra: project, plan, risks, decisions: { C01: "rechazado" } })[0].status, "listo");
});

test("accepted progress overrides the previous percentage and finished work leaves the recommendations", () => {
  const updated = { constraints: [], items: [
    { id: "P01", seen_state: "en_curso", evidence_change_ids: ["a"] },
    { id: "P04", seen_state: "terminado", evidence_change_ids: ["b"] },
  ] };
  const result = tomorrowPlan(obra, updated, { a: "aceptado", b: "aceptado" }, null);
  assert.deepEqual(result.finished.map((item) => item.id), ["P04"]);
  assert.deepEqual(result.blocked.map(({ item }) => item.id), ["P02", "P07"]);
  assert.deepEqual(result.recommended.map(({ item }) => item.id), ["P03", "P05"]);
});

test("a saved update includes unreviewed readings but excludes rejected evidence", () => {
  const reviewed = { items: [
    { id: "P06", seen_state: "terminado", evidence_change_ids: ["a", "b"] },
    { id: "P04", seen_state: "terminado", evidence_change_ids: ["c"] },
  ], constraints: [] };
  const changes = [
    { id: "a", confidence: 0.95, to: "terminado" },
    { id: "b", confidence: 0.8, to: "en_curso" },
  ];
  const result = tomorrowPlan(obra, reviewed, { a: "rechazado", b: "aceptado" }, risks, { changes, confirmed: true });
  assert.equal(result.blocked[0].blockers.length, 2);
  assert.deepEqual(result.finished.map((item) => item.id), ["P04"]);
});
