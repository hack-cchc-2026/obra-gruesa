import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { start } from "../main.mjs";
import { createStore } from "../../store/store.mjs";

process.env.LLM_MODE = "cache";
const KEY = "sk_test_esta_llave_no_sale_42";

let server;
let session;
let authorization;
function headers() {
  return {
    ...(session && { "x-call-session": session }),
    ...(authorization && { authorization }),
  };
}
async function authorizePhone() {
  process.env.LLAMADA_PASSWORD = randomUUID();
  assert.equal((await get("/api/llamadas/estado")).status, 401);
  authorization = "Basic " + Buffer.from("torre:" + process.env.LLAMADA_PASSWORD).toString("base64");
}
async function answer(id) {
  const res = await post(`/api/llamadas/${id}/contestar`);
  assert.equal(res.status, 200);
  session = res.json.session;
  assert.ok(session);
  assert.ok(!JSON.stringify(await state()).includes(session));
}

let base;
let upstream;
let upstreamStatus = 200;
let upstreamKey = null;
let dialedNumber;

before(async () => {
  ({ server } = await start({ port: 0, store: createStore({ persist: false }) }));
  base = `http://127.0.0.1:${server.address().port}`;
  upstream = createServer(async (req, res) => {
    if (req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      dialedNumber = JSON.parse(body).to_number;
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ conversation_id: "test-call" }));
      return;
    }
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
  session = authorization = null;
  delete process.env.LLAMADA_PASSWORD;
  delete process.env.LLAMADA_NUMBER_A02;
  delete process.env.ELEVENLABS_PHONE_NUMBER_ID;
  upstreamStatus = 200;
  await post("/api/scene/reset");
});

async function post(path, body) {
  const res = await fetch(base + path, {
    method: "POST", headers: { ...headers(), "content-type": "application/json" }, body: JSON.stringify(body || {}),
  });
  const raw = await res.text();
  return { status: res.status, raw, json: JSON.parse(raw) };
}
async function get(path) {
  const res = await fetch(base + path, { headers: headers() });
  const raw = await res.text();
  return { status: res.status, raw, json: JSON.parse(raw) };
}
const state = async () => (await get("/api/state")).json;

test("without the key the token route answers simulado and the call is labeled simulada", async () => {
  const { json } = await post("/api/llamadas/ejemplos/incidencia");
  assert.equal(json.simulado, true);
  await answer(json.llamada_id);
  const token = await get(`/api/llamadas/${json.llamada_id}/token`);
  assert.equal(token.status, 200);
  assert.equal(token.json.simulado, true);
  assert.equal(token.json.conversationToken, undefined);
});

test("with the key the browser gets a token and never the key, also when ElevenLabs fails", async () => {
  process.env.ELEVENLABS_API_KEY = KEY;
  await authorizePhone();
  process.env.ELEVENLABS_AGENT_ID = "agent_prueba";
  process.env.ELEVENLABS_API_BASE = `http://127.0.0.1:${upstream.address().port}`;

  const rang = await post("/api/llamadas/ejemplos/incidencia");
  assert.equal(rang.json.simulado, false);
  await answer(rang.json.llamada_id);
  const ok = await get(`/api/llamadas/${rang.json.llamada_id}/token`);
  assert.equal(upstreamKey, KEY);
  assert.equal(ok.json.conversationToken, "token-corto");
  assert.match(ok.json.variables.apertura, /canalización/);

  assert.equal((await get(`/api/llamadas/${rang.json.llamada_id}/token`)).status, 409);
  await post(`/api/llamadas/${rang.json.llamada_id}/colgar`);
  const next = await post("/api/llamadas/ejemplos/incidencia");
  await answer(next.json.llamada_id);
  upstreamStatus = 401;
  const failed = await get(`/api/llamadas/${next.json.llamada_id}/token`);
  assert.equal(failed.json.simulado, true);
  assert.equal((await state()).llamadas.at(-1).simulado, true);

  const pages = [rang.raw, ok.raw, failed.raw, (await get("/api/llamadas/estado")).raw, (await get("/api/state")).raw];
  for (const raw of pages) assert.ok(!raw.includes(KEY), "a response carries the API key");
});

test("a call that ended cannot mint tokens, so the public URL cannot spend the key", async () => {
  process.env.ELEVENLABS_API_KEY = KEY;
  await authorizePhone();
  process.env.ELEVENLABS_AGENT_ID = "agent_prueba";
  const { json } = await post("/api/llamadas/ejemplos/incidencia");
  await post(`/api/llamadas/${json.llamada_id}/colgar`);
  assert.equal((await get(`/api/llamadas/${json.llamada_id}/token`)).status, 409);
});

test("POST /api/llamadas with a finding_id calls the jefe de obra about that card", async () => {
  await post("/api/audit");
  const card = (await state()).findings.find((f) => f.item_id === "P07");
  const { status, json } = await post("/api/llamadas", { finding_id: card.id });
  assert.equal(status, 200);
  const c = (await state()).llamadas.find((l) => l.id === json.llamada_id);
  assert.equal(c.to_id, "A02");
  assert.deepEqual(c.contexto, { finding_id: card.id });
  assert.equal((await post("/api/llamadas", { finding_id: "no-existe" })).status, 404);
});

test("a tool posted by the phone runs through the dispatcher and a forbidden one is refused", async () => {
  const { json } = await post("/api/llamadas/ejemplos/adicional", { ensayo: true });
  await answer(json.llamada_id);
  const bad = await post(`/api/llamadas/${json.llamada_id}/herramientas/confirmar_accion`, { finding_id: "x" });
  assert.equal(bad.status, 403);
  const ok = await post(`/api/llamadas/${json.llamada_id}/herramientas/registrar_adicional`, { message_id: "M16" });
  assert.equal(ok.status, 200);
  assert.equal((await state()).adicionales.length, 1);
});

test("a new call emits the ringing llamada over SSE", async () => {
  const controller = new AbortController();
  const events = fetch(`${base}/api/events`, { signal: controller.signal }).then(async (res) => {
    const reader = res.body.getReader();
    let text = "";
    while (!text.includes('"status":"sonando"')) text += new TextDecoder().decode((await reader.read()).value);
    controller.abort();
    return text;
  });
  await new Promise((r) => setTimeout(r, 50));
  await post("/api/llamadas/ejemplos/adicional", { ensayo: true });
  assert.match(await events, /"table":"llamadas"/);
});

test("the authorized phone answers before deciding and the next call waits for hangup", async () => {
  await authorizePhone();
  const { json: first } = await post("/api/llamadas/ejemplos/adicional", { ensayo: true });
  const path = `/api/llamadas/${first.llamada_id}`;
  const decision = path + "/herramientas/registrar_adicional";
  assert.equal((await post(decision, { message_id: "M16" })).status, 409);
  assert.equal((await get(path + "/token")).status, 409);
  await answer(first.llamada_id);
  const { json: second } = await post("/api/llamadas/ejemplos/incidencia", { ensayo: true });
  const queued = (await state()).llamadas;
  assert.deepEqual(queued.map(c => c.status), ["en_curso", "en_espera"]);
  assert.equal(queued[1].started_at, null);
  const phone = session;
  session = null;
  assert.equal((await get(path + "/token")).status, 403);
  assert.equal((await post(decision, { message_id: "M16" })).status, 403);
  assert.equal((await state()).adicionales.length, 0);
  session = phone;
  assert.equal((await post(decision, { message_id: "M16" })).status, 200);
  await post(path + "/colgar");
  assert.equal((await post(decision, { message_id: "M16" })).status, 409);
  await answer(second.llamada_id);
  assert.equal((await state()).adicionales.length, 1);
});

test("only the configured phone destination is dialed via the local provider fixture", async () => {
  process.env.ELEVENLABS_API_KEY = KEY;
  await authorizePhone();
  process.env.ELEVENLABS_AGENT_ID = "agent_prueba";
  process.env.ELEVENLABS_PHONE_NUMBER_ID = "phone_fixture";
  process.env.ELEVENLABS_API_BASE = `http://127.0.0.1:${upstream.address().port}`;
  process.env.LLAMADA_NUMBER_A02 = "+12025550101";
  const body = {
    transporte: "telefono", to_actor_id: "A02", motivo: "posible_adicional",
    contexto: { adicional_message_id: "M16" }, acciones_permitidas: ["registrar_adicional"],
  };
  assert.equal((await post("/api/llamadas", { ...body, to_number: "+12025550102" })).status, 403);
  assert.equal((await state()).llamadas.length, 0);
  assert.equal(dialedNumber, undefined);
  const res = await post("/api/llamadas", body);
  assert.equal(res.status, 200);
  assert.equal(dialedNumber, process.env.LLAMADA_NUMBER_A02);
  const path = `/api/llamadas/${res.json.llamada_id}`;
  assert.equal((await post(path + "/contestar")).status, 409);
  assert.equal((await get(path + "/token")).status, 409);
  assert.equal((await state()).llamadas[0].transporte, "telefono");
});

test("a real voice configuration requires explicit access even on the demo machine", async () => {
  process.env.ELEVENLABS_API_KEY = KEY;
  process.env.ELEVENLABS_AGENT_ID = "agent_prueba";
  process.env.ELEVENLABS_API_BASE = `http://127.0.0.1:${upstream.address().port}`;
  assert.equal((await get("/api/llamadas/estado")).status, 403);
  await authorizePhone();
  assert.equal((await get("/api/llamadas/estado")).json.real, true);
});
