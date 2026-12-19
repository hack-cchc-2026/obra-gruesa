import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildSeed } from "../store/seed.mjs";
import { reviewTomorrow } from "./reglas.mjs";

const example = (name) => JSON.parse(readFileSync(new URL(`../contrato/ejemplos/${name}.json`, import.meta.url), "utf8"));

function scene() {
  const state = buildSeed();
  const updates = example("site_updates").map((update) => {
    const message = state.messages.find((row) => row.id === update.message_id);
    return {
      ...update, occurred_at: message.at,
      raw: { text: message.text, photo: message.photo, audio: message.audio?.transcript },
    };
  });
  return {
    items: state.program_reference, constraints: state.constraints, workers: state.workers,
    updates, commitments: state.commitments, fronts: state.fronts, actors: state.actors,
    today: state.meta.date, tomorrow: state.meta.tomorrow,
  };
}

const decisionFields = (cards) => Object.fromEntries(cards.map(({ item_id, status, blocked_by, severity, reasons }) =>
  [item_id, { status, blocked_by, severity, reasons: reasons.map(({ type }) => type) }]));

test("the seeded review matches the contract cards and recommends the expected contacts", () => {
  const input = scene();
  const original = structuredClone(input);
  const cards = reviewTomorrow(input);
  assert.deepEqual(input, original);
  assert.equal(cards.length, 5);
  assert.deepEqual(decisionFields(cards), decisionFields(example("cartas")));
  const standalone = cards.filter((card) => card.status !== "depende");
  assert.deepEqual(standalone.map((card) => [card.item_id, card.action.to_id]), [
    ["P07", "A05"], ["P02", "A03"], ["P04", "A05"],
  ]);
  assert.ok(standalone.every((card) => card.evidence.includes(card.face_evidence)));
  assert.deepEqual(standalone[1].reasons[0].refs, ["T02", "T03"]);
  assert.match(standalone[1].face_evidence.text, /Hugo Castro \(L\).*Iván Torres \(TR\)/);
  assert.ok(cards.filter((card) => card.status === "depende").every((card) => card.blocked_by === standalone[1].id));
  assert.doesNotMatch(JSON.stringify(cards.map((card) => card.options)), /\bhours?\b|\bHH\b|\bpesos\b|\$/i);
});

test("raw M11 and M12 match the contract before the scene has normalized updates", () => {
  const input = scene();
  input.updates = buildSeed().messages.filter((message) => ["M11", "M12"].includes(message.id));
  const cards = reviewTomorrow(input);
  assert.deepEqual(decisionFields(cards), decisionFields(example("cartas")));
  assert.equal(cards.find((card) => card.item_id === "P07").action.to_id, "A05");
});

test("M11 text alone detects the unfinished predecessor only on the local report day", () => {
  const input = scene();
  const update = input.updates.find((row) => row.message_id === "M11");
  delete update.role;
  delete update.what_happened;
  update.occurred_at = "2026-12-22T01:00:00Z";
  update.raw.text += " Se informó una falla.";
  const office = () => reviewTomorrow(input).find((card) => card.item_id === "P07");
  const card = office();
  assert.equal(card.reasons[0].type, "frente_no_listo");
  assert.deepEqual(card.reasons[0].refs, ["M11", "P06"]);
  assert.equal(card.face_evidence.ref, "M11");
  assert.match(card.title, /compromiso en riesgo/i);
  assert.match(card.face_evidence.text, /compromiso en riesgo/);
  assert.doesNotMatch(JSON.stringify(card), /\bfallas?\b/i);

  update.occurred_at = "2026-12-22T03:00:00Z";
  assert.deepEqual(office().reasons.map(({ type }) => type), ["restriccion_pendiente"]);
  update.occurred_at = "2026-12-22T01:00:00Z";
  update.raw.text = "Ya no faltan cajas; el frente quedó listo.";
  assert.deepEqual(office().reasons.map(({ type }) => type), ["restriccion_pendiente"]);
});

test("eligibility, due dates and commitment time determine cards outside the seed case", () => {
  const { today, tomorrow, actors } = scene();
  const work = (id, start = tomorrow, end = tomorrow) => ({ id, name: id, front_id: "F01", foreman_id: "A03", start, end });
  const commitment = (id, start_time) => ({ id: `K-${id}`, item_id: id, date: tomorrow, start_time, people: 1 });
  const pending = (item_id, needed_by) => ({ id: `R-${item_id}`, item_id, needed_by, status: "pendiente", description: "Protocolo" });
  const cards = reviewTomorrow({
    items: [work("late"), work("no-commitment"), work("not-planned", today, today),
      work("committed-only", "2026-12-23", "2026-12-23"), work("early")],
    constraints: [pending("early", tomorrow), pending("late", today), pending("no-commitment", "2026-12-23")],
    commitments: [commitment("late", "10:00"), commitment("committed-only", "09:00"), commitment("early", "08:00")],
    workers: [{ foreman_id: "A03", days: { [tomorrow]: "P" } }],
    updates: [], fronts: [], actors, today, tomorrow,
  });
  assert.deepEqual(cards.map(({ item_id, status, severity }) => [item_id, status, severity]), [
    ["early", "en_riesgo", 1], ["committed-only", "listo", 3], ["late", "en_riesgo", 3],
    ["no-commitment", "listo", 3],
  ]);
  assert.equal(cards.at(-1).commitment_id, null);
});

test("access follows front topology and points to the generated blocker card", () => {
  const input = scene();
  const originalFront = input.fronts.find((front) => front.blocks_access_to.length);
  const replacement = { ...originalFront, id: "paso", name: "Pasadizo común" };
  input.fronts = input.fronts.map((front) => front === originalFront ? replacement : front);
  input.items = input.items.map((item) => item.front_id === originalFront.id ? { ...item, front_id: replacement.id } : item);
  const cards = reviewTomorrow(input);
  const blocker = cards.find((card) => card.front_id === replacement.id);
  assert.notEqual(blocker.id, "C-escalera");
  assert.deepEqual(cards.filter((card) => card.blocked_by === blocker.id).map(({ item_id }) => item_id), ["P03", "P05"]);

  replacement.blocks_access_to = [];
  assert.ok(reviewTomorrow(input).every((card) => !card.reasons.some(({ type }) => type === "acceso_bloqueado")));
});
