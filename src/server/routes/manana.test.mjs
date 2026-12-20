import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { start } from "../main.mjs";
import { createStore } from "../../store/store.mjs";
import { buildSeed } from "../../store/seed.mjs";
import { runAudit } from "./manana.mjs";

let server;
let base;

before(async () => {
  ({ server } = await start({ port: 0, store: createStore({ persist: false }) }));
  base = `http://localhost:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); });

const post = async (path, body) => {
  const res = await fetch(base + path, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}),
  });
  return { status: res.status, json: await res.json() };
};
const state = async () => (await fetch(`${base}/api/state`)).json();
const reset = () => post("/api/scene/reset");

test("audit keeps 3 compromisos en riesgo on top and the 2 that depend on the escalera inside it", async () => {
  await reset();
  const { status, json } = await post("/api/audit");
  assert.equal(status, 200);
  assert.equal(typeof json.simulado, "boolean");

  const findings = (await state()).findings;
  const top = findings.filter((c) => c.status === "en_riesgo");
  const dependent = findings.filter((c) => c.status === "depende");
  assert.deepEqual(top.map((c) => c.item_id).sort(), ["P02", "P04", "P07"]);
  assert.deepEqual(dependent.map((c) => c.item_id).sort(), ["P03", "P05"]);
  const escalera = top.find((c) => c.item_id === "P02");
  for (const c of dependent) assert.equal(c.blocked_by, escalera.id);
  for (const c of top) {
    assert.equal(c.state, "pendiente");
    assert.equal(c.action.kind, "whatsapp");
  }
});

test("running the audit twice replaces tomorrow's cards instead of piling them up", async () => {
  await reset();
  const once = (await post("/api/audit")).json.cards.length;
  await post("/api/audit");
  assert.equal((await state()).findings.length, once);
});

test("the WhatsApp lands in the responsable's chat and the card moves to whatsapp_enviado", async () => {
  await reset();
  await post("/api/audit");
  const card = (await state()).findings.find((c) => c.item_id === "P07");

  const events = fetch(`${base}/api/events`).then(async (res) => {
    const reader = res.body.getReader();
    let text = "";
    while (!text.includes('"table":"messages"')) text += new TextDecoder().decode((await reader.read()).value);
    reader.cancel();
    return text;
  });
  await new Promise((r) => setTimeout(r, 50));

  const { status, json } = await post(`/api/findings/${card.id}/action`);
  assert.equal(status, 200);
  assert.equal(json.finding.state, "whatsapp_enviado");
  assert.equal(json.finding.history.length, 1);
  assert.match(await events, /"chat_id":"A05"/);

  const s = await state();
  const chat = s.messages.filter((m) => m.chat_id === card.action.to_id);
  assert.equal(chat.length, 1);
  assert.equal(chat[0].text, card.action.text);
  assert.equal(chat[0].from_id, s.meta.owner_id);

  const again = await post(`/api/findings/${card.id}/action`);
  assert.equal(again.status, 409);
  assert.equal((await state()).messages.filter((m) => m.chat_id === card.action.to_id).length, 1);
});

test("otra opción sends the text the oficina técnica wrote", async () => {
  await reset();
  await post("/api/audit");
  const card = (await state()).findings.find((c) => c.item_id === "P02");
  await post(`/api/findings/${card.id}/action`, { text: "Luis, parte el miércoles con los tres." });
  const chat = (await state()).messages.filter((m) => m.chat_id === "A03");
  assert.deepEqual(chat.map((m) => m.text), ["Luis, parte el miércoles con los tres."]);
});

test("a card that depends on another has no WhatsApp of its own", async () => {
  await reset();
  await post("/api/audit");
  const card = (await state()).findings.find((c) => c.status === "depende");
  assert.equal((await post(`/api/findings/${card.id}/action`)).status, 409);
});

test("descartar needs a note and closes the card", async () => {
  await reset();
  await post("/api/audit");
  const card = (await state()).findings.find((c) => c.item_id === "P04");
  assert.equal((await post(`/api/findings/${card.id}/decision`, { verdict: "descartada" })).status, 400);
  const { status, json } = await post(`/api/findings/${card.id}/decision`, {
    verdict: "descartada", note: "Jorge ya mandó la foto por el grupo",
  });
  assert.equal(status, 200);
  assert.equal(json.finding.state, "descartada");
  assert.equal(json.finding.decision.note, "Jorge ya mandó la foto por el grupo");
  assert.equal((await post(`/api/findings/${card.id}/action`)).status, 409);
});

test("GET /api/findings returns the same cards the audit stored", async () => {
  await post("/api/audit");
  const res = await fetch(`${base}/api/findings`);
  assert.equal(res.status, 200);
  const { findings } = await res.json();
  assert.deepEqual(findings.map((f) => f.id).sort(), (await state()).findings.map((f) => f.id).sort());
  assert.ok(findings.length > 0);
});

test("running the audit again keeps a sent WhatsApp as sent", async () => {
  await reset();
  await post("/api/audit");
  const card = (await state()).findings.find((c) => c.item_id === "P07");
  await post(`/api/findings/${card.id}/action`);
  await post("/api/audit");
  const again = (await state()).findings.find((c) => c.id === card.id);
  assert.equal(again.state, "whatsapp_enviado");
  assert.equal(again.history.length, 1);
  assert.equal((await post(`/api/findings/${card.id}/action`)).status, 409);
});

test("the server cards say who wrote each message and at what Chile time", async () => {
  await reset();
  await post("/api/audit");
  const card = (await state()).findings.find((c) => c.item_id === "P07");
  assert.equal(card.face_evidence.ref, "M11");
  assert.equal(card.face_evidence.author_id, "A05");
  assert.match(card.face_evidence.text, /^Jorge Muñoz, 16:45: "/);
});

test("the audit reads today's group photos from the cache and puts Luis's 08:40 photo on the escalera card", async () => {
  await reset();
  await post("/api/audit");
  const s = await state();
  assert.ok(s.site_updates.some((u) => u.message_id === "M05" && u.front_id === "F03" && u.item_id === "P02"));
  const escalera = s.findings.find((c) => c.item_id === "P02");
  const photo = escalera.evidence.find((e) => e.kind === "foto" && e.ref === "M05");
  assert.equal(photo?.photo, "foto-03.jpg");
  assert.equal(photo.author_id, "A03");
  assert.deepEqual(s.findings.filter((c) => c.status === "en_riesgo").map((c) => c.item_id).sort(), ["P02", "P04", "P07"]);
  assert.deepEqual(s.findings.filter((c) => c.status === "depende").map((c) => c.item_id).sort(), ["P03", "P05"]);
});

test("the audit stores the counts for the header and what it crossed", async () => {
  await reset();
  await post("/api/audit");
  const { audit } = (await state()).meta;
  assert.deepEqual(audit.counts, { en_riesgo: 3, confirmar: 0, depende: 2, listo: 0 });
  assert.deepEqual(audit.read, { items: 5, constraints: 11, workers: 16, messages: 13 });
});

test("a send made while the audit reads photos survives the audit", async () => {
  const unit = createStore({ persist: false });
  unit.replace(buildSeed());
  await runAudit(unit);
  const card = unit.snapshot().findings.find((c) => c.status === "en_riesgo");
  const pending = runAudit(unit);
  const message = unit.insert("messages", {
    chat_id: card.action.to_id, from_id: unit.meta().owner_id, text: card.action.text,
    photo: null, audio: null, buttons: [], reply_to: null, at: unit.now(), status: "delivered", finding_id: card.id,
  });
  unit.update("findings", card.id, { state: "whatsapp_enviado" });
  await pending;
  const after = unit.snapshot();
  assert.ok(after.messages.some((m) => m.id === message.id));
  assert.equal(after.findings.find((c) => c.id === card.id).state, "whatsapp_enviado");
});
