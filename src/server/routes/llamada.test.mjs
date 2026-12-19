import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { start } from "../main.mjs";
import { createStore } from "../../store/store.mjs";

process.env.LLM_MODE = "cache";
const KEY = "sk_test_esta_llave_no_sale_42";

let server;
let base;
let upstream;
let upstreamStatus = 200;
let upstreamKey = null;

before(async () => {
  ({ server } = await start({ port: 0, store: createStore({ persist: false }) }));
  base = `http://127.0.0.1:${server.address().port}`;
  upstream = createServer((req, res) => {
    upstreamKey = req.headers["xi-api-key"];
    res.writeHead(upstreamStatus, { "content-type": "application/json" });
    res.end(JSON.stringify(upstreamStatus === 200
      ? { token: "token-corto", conversation_id: "conv_1" }
      : { detail: `invalid key ${upstreamKey}` }));
  });
  await new Promise((r) => upstream.listen(0, "127.0.0.1", r));
});
after(() => {
  server.closeAllConnections(); server.close();
  upstream.closeAllConnections(); upstream.close();
});
beforeEach(async () => {
  delete process.env.ELEVENLABS_API_KEY;
  delete process.env.ELEVENLABS_AGENT_ID;
  delete process.env.ELEVENLABS_API_BASE;
  upstreamStatus = 200;
  await post("/api/scene/reset");
});

async function post(path, body) {
  const res = await fetch(base + path, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}),
  });
  const raw = await res.text();
  return { status: res.status, raw, json: JSON.parse(raw) };
}
async function get(path) {
  const res = await fetch(base + path);
  const raw = await res.text();
  return { status: res.status, raw, json: JSON.parse(raw) };
}
const state = async () => (await get("/api/state")).json;

test("without the key the token route answers simulado and the call is labeled simulada", async () => {
  const { json: { call } } = await post("/api/llamada/sonar");
  assert.equal(call.simulado, true);
  const { status, json } = await get(`/api/llamada/token?call_id=${call.id}`);
  assert.equal(status, 200);
  assert.equal(json.simulado, true);
  assert.equal(json.conversationToken, undefined);
});

test("with the key the browser gets a token and never the key, also when ElevenLabs fails", async () => {
  process.env.ELEVENLABS_API_KEY = KEY;
  process.env.ELEVENLABS_AGENT_ID = "agent_prueba";
  process.env.ELEVENLABS_API_BASE = `http://127.0.0.1:${upstream.address().port}`;

  const rang = await post("/api/llamada/sonar");
  assert.equal(rang.json.call.simulado, false);
  const ok = await get(`/api/llamada/token?call_id=${rang.json.call.id}`);
  assert.equal(upstreamKey, KEY);
  assert.equal(ok.json.conversationToken, "token-corto");
  assert.equal(ok.json.variables.hh, "9");

  upstreamStatus = 401;
  const failed = await get(`/api/llamada/token?call_id=${rang.json.call.id}`);
  assert.equal(failed.json.simulado, true);
  assert.equal((await state()).calls.at(-1).simulado, true);

  const pages = [rang.raw, ok.raw, failed.raw, (await get("/api/llamada/adicional")).raw, (await get("/api/state")).raw];
  for (const raw of pages) assert.ok(!raw.includes(KEY), "a response carries the API key");
});

test("the token route refuses when no call is ringing, so the public URL cannot mint tokens", async () => {
  process.env.ELEVENLABS_API_KEY = KEY;
  process.env.ELEVENLABS_AGENT_ID = "agent_prueba";
  const { status } = await get("/api/llamada/token");
  assert.equal(status, 409);
});

test("registrar creates exactly one adicional of 9 HH with respaldo N° 07", async () => {
  const { json: { call } } = await post("/api/llamada/sonar", { ensayo: true });
  assert.match(call.opening, /9 horas hombre/);
  const first = await post("/api/llamada/registrar", { call_id: call.id, nota: "Sí, regístralo" });
  const again = await post("/api/llamada/registrar", { call_id: call.id });
  assert.equal(first.status, 200);
  assert.equal(again.json.duplicate, true);

  const s = await state();
  assert.equal(s.adicionales.length, 1);
  const [a] = s.adicionales;
  assert.equal(a.estado, "registrado");
  assert.equal(a.respaldo, "07");
  assert.deepEqual([a.personas, a.horas, a.hh], [2, 4.5, 9]);
  assert.equal(a.message_id, "M16");
  assert.equal(a.item_id, "P03");
  assert.deepEqual(a.evidencia.map((e) => e.kind), ["audio", "mensaje", "tarja"]);
  assert.match(a.aprobado_por, /simulada/);
  assert.equal(s.meta.next_respaldo, 8);
  assert.equal(s.calls.at(-1).outcome.estado, "registrado");
});

test("descartar records the reason and gives no respaldo", async () => {
  const { json: { call } } = await post("/api/llamada/sonar", { ensayo: true });
  assert.equal((await post("/api/llamada/descartar", { call_id: call.id })).status, 400);
  const { status, json } = await post("/api/llamada/descartar", { call_id: call.id, motivo: "Primero hablo con el mandante" });
  assert.equal(status, 200);
  assert.equal(json.adicional.estado, "descartado");
  assert.equal(json.adicional.motivo_descarte, "Primero hablo con el mandante");
  assert.equal(json.adicional.respaldo, null);
  const s = await state();
  assert.equal(s.adicionales.length, 1);
  assert.equal(s.meta.next_respaldo, 7);
});

test("sonar emits the ringing call over SSE", async () => {
  const controller = new AbortController();
  const events = fetch(`${base}/api/events`, { signal: controller.signal }).then(async (res) => {
    const reader = res.body.getReader();
    let text = "";
    while (!text.includes('"status":"sonando"')) text += new TextDecoder().decode((await reader.read()).value);
    controller.abort();
    return text;
  });
  await new Promise((r) => setTimeout(r, 50));
  await post("/api/llamada/sonar", { ensayo: true });
  assert.match(await events, /"table":"calls"/);
});
