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
  assert.deepEqual(standalone.map((card) => card.title), [
    "Canalización pendiente", "Llega 1 de 3 carpinteros", "Focos sin reporte",
  ]);
  assert.ok(cards.every(({ title }) => title && title.length <= 28 && !/…|\.{3,}/u.test(title)));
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

test("a report of a worker absence does not make the front unready", () => {
  const input = scene();
  const update = input.updates.find((row) => row.message_id === "M11");
  update.raw.text = "Hoy faltó Pedro";
  const card = reviewTomorrow(input).find((row) => row.item_id === "P07");
  assert.deepEqual(card.reasons.map(({ type }) => type), ["restriccion_pendiente"]);
});

test("a report marked not useful cannot make the front unready", () => {
  const input = scene();
  const update = input.updates.find((row) => row.message_id === "M11");
  update.useful_for_decisions = false;
  const card = reviewTomorrow(input).find((row) => row.item_id === "P07");
  assert.deepEqual(card.reasons.map(({ type }) => type), ["restriccion_pendiente"]);
});

test("a photo reading classified as a visible blocker does not need a text pattern", () => {
  const input = scene();
  const update = input.updates.find((row) => row.message_id === "M11");
  update.source_kind = "seen";
  update.raw = { photo: "foto-01.jpg", text: "Oficina 7, foto de hoy" };
  update.what_happened = "El acceso a la oficina está ocupado por escombros";
  const office = () => reviewTomorrow(input).find((card) => card.item_id === "P07");
  assert.deepEqual(office().reasons.map(({ type }) => type), ["frente_no_listo", "restriccion_pendiente"]);
  assert.ok(office().face_evidence.text.endsWith(update.what_happened));
  update.useful_for_decisions = false;
  assert.deepEqual(office().reasons.map(({ type }) => type), ["restriccion_pendiente"]);
  update.useful_for_decisions = true;
  update.source_kind = "entered";
  assert.deepEqual(office().reasons.map(({ type }) => type), ["restriccion_pendiente"]);
});

test("missing supplies are recognized when the quantity is written in words", () => {
  const input = scene();
  const update = input.updates.find((row) => row.message_id === "M11");
  for (const quantity of ["dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"]) {
    update.raw.text = `Faltaron ${quantity} cajas`;
    const card = reviewTomorrow(input).find((row) => row.item_id === "P07");
    assert.deepEqual(card.reasons.map(({ type }) => type), ["frente_no_listo", "restriccion_pendiente"]);
  }
});

test("simultaneous commitments cannot both count the same present worker", () => {
  const { today, tomorrow } = scene();
  const items = ["P-one", "P-two", "P-later"].map((id) => ({
    id, name: "Instalación de focos", front_id: "F01", foreman_id: "A05", start: tomorrow, end: tomorrow,
  }));
  const commitments = items.map((item, index) => ({
    id: `K-${item.id}`, item_id: item.id, people: 1, date: tomorrow, start_time: index === 2 ? "09:00" : "08:00",
  }));
  const workers = [{ id: "T01", name: "Jorge Muñoz", foreman_id: "A05", days: { [tomorrow]: "P" } }];
  const cards = reviewTomorrow({
    items, constraints: [], workers, updates: [], commitments, fronts: [], actors: [], today, tomorrow,
  });
  assert.deepEqual(cards.map(({ item_id, status, reasons }) => [item_id, status, reasons.map(({ type }) => type)]), [
    ["P-two", "en_riesgo", ["cuadrilla_incompleta"]],
    ["P-later", "en_riesgo", ["cuadrilla_incompleta"]], ["P-one", "listo", []],
  ]);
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
  assert.match(card.reasons[0].text, /compromiso en riesgo/i);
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
    workers: ["T01", "T02", "T03"].map((id) => ({ id, foreman_id: "A03", days: { [tomorrow]: "P" } })),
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

test("the WhatsApp about an unfinished front names the partida that has to finish first", () => {
  const card = reviewTomorrow(scene()).find((row) => row.item_id === "P07");
  assert.equal(card.action.to_id, "A05");
  assert.match(card.action.text, /canalización eléctrica oficina 7/);
});

test("message and constraint evidence say who reported it and when, in Chile time", () => {
  const card = reviewTomorrow(scene()).find((row) => row.item_id === "P07");
  assert.equal(card.face_evidence.author_id, "A05");
  assert.match(card.face_evidence.text, /^Jorge Muñoz, 16:45: "/);
  assert.ok(card.evidence.includes(card.face_evidence));
  assert.equal(card.evidence.find((row) => row.kind === "restriccion").owner_id, "A07");
});

test("a confident photo of the partida is evidence and never changes the decision; a doubtful one stays out", () => {
  const input = scene();
  const before = decisionFields(reviewTomorrow(input));
  const photo = { author_id: "A03", item_id: "P02", front_id: "F03", role: "avance", useful_for_decisions: true,
    occurred_at: "2026-12-21T11:40:00Z", what_happened: "Revestimiento en los peldaños. Herramientas encima.", raw: { photo: "foto-03.jpg" } };
  input.updates.push({ ...photo, message_id: "MZ", confidence: 0.9 }, { ...photo, message_id: "MW", confidence: 0.4 });
  const cards = reviewTomorrow(input);
  assert.deepEqual(decisionFields(cards), before);
  const photos = cards.find((card) => card.item_id === "P02").evidence.filter((row) => row.kind === "foto");
  const sure = photos.find((row) => row.ref === "MZ");
  assert.equal(sure.photo, "foto-03.jpg");
  assert.match(sure.text, /^Foto de Luis Pérez, 08:40, sin texto/);
  assert.ok(!photos.some((row) => row.ref === "MW"));
});

test("a missing person is not an unfinished front, a missing material still is", () => {
  const report = (text) => {
    const input = scene();
    input.updates.push({ message_id: "MX", author_id: "A05", item_id: "P04", front_id: "F05", role: "problema",
      occurred_at: "2026-12-21T20:00:00Z", raw: { text } });
    return reviewTomorrow(input).find((card) => card.item_id === "P04").reasons.map(({ type }) => type);
  };
  for (const text of ["Hoy faltó Pedro", "faltaron 2 maestros", "no llegó el maestro", "Pedro no llegó", "no falta nada", "quedó listo"]) {
    assert.ok(!report(text).includes("frente_no_listo"), text);
  }
  for (const text of ["faltaron 2 cajas", "no llegó el hormigón", "quedó pendiente", "se suspendió el hormigonado", "no quedó listo"]) {
    assert.ok(report(text).includes("frente_no_listo"), text);
  }
});

test("an update marked as not useful for decisions never puts a front at risk", () => {
  const input = scene();
  input.updates.push({ message_id: "MY", author_id: "A02", item_id: null, front_id: "F07", useful_for_decisions: false,
    occurred_at: "2026-12-21T21:10:00Z", raw: { text: "El dormitorio 2 no quedó listo" } });
  const aseo = reviewTomorrow(input).find((card) => card.item_id === "P05");
  assert.equal(aseo.status, "depende");
  assert.deepEqual(aseo.reasons.map(({ type }) => type), ["acceso_bloqueado"]);
});

test("two commitments of one foreman tomorrow do not count the same crew twice", () => {
  const input = scene();
  input.items.push({ id: "P14", name: "Enchufes oficina 7", front_id: "F09", specialty: "Electricidad", foreman_id: "A05",
    start: input.tomorrow, end: input.tomorrow, crew_size: 1 });
  input.commitments.push({ id: "K09", item_id: "P14", date: input.tomorrow, people: 1, start_time: "11:00" });
  const cards = reviewTomorrow(input);
  const crew = (id) => cards.find((card) => card.item_id === id).reasons.find(({ type }) => type === "cuadrilla_incompleta");
  assert.equal(crew("P04"), undefined);
  assert.deepEqual(crew("P14").refs, ["P04"]);
  assert.match(crew("P14").text, /0 de 1 personas disponibles.*en Focos empotrados hall 2º piso a las 09:00/);
});

test("a tentative photo neither reports progress nor blocks the front", () => {
  const input = scene();
  const before = decisionFields(reviewTomorrow(input));
  const photo = { message_id: "MX", item_id: "P04", front_id: "F05", source_kind: "seen",
    occurred_at: "2026-12-21T11:40:00Z", raw: { photo: "foto-03.jpg" }, confidence: 0.55 };
  input.updates.push(photo);
  for (const role of ["avance", "problema"]) {
    photo.role = role;
    assert.deepEqual(decisionFields(reviewTomorrow(input)), before);
  }
  photo.confidence = 0.6;
  const card = reviewTomorrow(input).find((row) => row.item_id === "P04");
  assert.equal(card.reasons[0].type, "frente_no_listo");
  assert.equal(card.evidence.filter((proof) => proof.ref === "MX").length, 1);
});
