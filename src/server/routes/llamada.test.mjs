import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { start } from "../main.mjs";
import { createStore } from "../../store/store.mjs";
import { ringMode } from "../../web/llamada-qr/modo.mjs";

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
let dialRequest;
let dialReply;
const TOKEN = "torre-token-de-prueba-0123456789";

before(async () => {
  ({ server } = await start({ port: 0, store: createStore({ persist: false }) }));
  base = `http://127.0.0.1:${server.address().port}`;
  upstream = createServer(async (req, res) => {
    if (req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      dialRequest = { path: req.url, body: JSON.parse(body) };
      dialedNumber = dialRequest.body.to_number;
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(dialReply));
      return;
    }
    if (req.url.startsWith("/v1/convai/conversations/")) {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ status: "initiated", transcript: [] }));
      return;
    }
    upstreamKey = req.headers["xi-api-key"];
    res.writeHead(upstreamStatus, { "content-type": "application/json" });
    res.end(JSON.stringify(upstreamStatus === 200
      ? { token: "token-corto", conversation_id: "conv_1" }
      : { detail: `invalid key ${upstreamKey}` }));
  });
  await new Promise((r) => upstream.listen(0, "127.0.0.1", r));
  // Every ElevenLabs call of this file, including the background follow-up of phone calls, goes to the fake.
  process.env.ELEVENLABS_API_BASE = `http://127.0.0.1:${upstream.address().port}`;
});
after(() => {
  server.closeAllConnections(); server.close();
  upstream.closeAllConnections(); upstream.close();
});
beforeEach(async () => {
  delete process.env.ELEVENLABS_API_KEY;
  delete process.env.ELEVENLABS_AGENT_ID;
  delete process.env.ELEVENLABS_PHONE_AGENT_ID;
  delete process.env.ELEVENLABS_PHONE_PROVIDER;
  delete process.env.LLAMADA_WEBHOOK_TOKEN;
  delete process.env.LLAMADA_TRANSPORTE;
  delete process.env.LLAMADA_RINGING_SECS;
  dialRequest = dialedNumber = undefined;
  dialReply = { success: true, message: "Llamada despachada", conversation_id: "conv_tel", sip_call_id: "sip_1" };
  session = authorization = null;
  delete process.env.LLAMADA_PASSWORD;
  delete process.env.LLAMADA_NUMBER_A02;
  delete process.env.LLAMADA_NUMBER_A06;
  delete process.env.LLAMADA_NUMBER_T12;
  delete process.env.LLAMADA_NUMBER_T16;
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

const attendance = (to_actor_id, worker_id) => ({
  to_actor_id, motivo: "marcaje_pendiente", contexto: worker_id ? { worker_id } : {},
});

test("the attendance call reads only the crew's pending marks and records receipt without changing tarja", async () => {
  const list = await get("/api/llamadas/marcajes");
  assert.equal(list.status, 200);
  const crew = list.json.cuadrillas.find(c => c.id === "A06");
  assert.deepEqual(crew.trabajadores.map(w => w.id), ["T12", "T13"]);
  assert.ok(list.json.cuadrillas.some(c => c.nombre.startsWith("Juanito") && c.trabajadores.length === 2));
  const workers = (await state()).workers;
  const response = await post("/api/llamadas", attendance("A06"));
  assert.equal(response.status, 200);
  assert.equal(response.json.simulado, true);
  const id = response.json.llamada_id;
  const call = (await state()).llamadas.find(c => c.id === id);
  assert.equal(call.to_id, "A06");
  for (const worker of crew.trabajadores) assert.ok(call.opening.includes(worker.nombre));
  assert.doesNotMatch(call.opening, /Matías Herrera/);
  assert.match(call.opening, /revisé la tarja y vi que Diego Morales y Elena Ríos no han marcado hoy\./);
  assert.equal(call.hechos.chip, "Tarja");
  assert.doesNotMatch(JSON.stringify({ hechos: call.hechos, apertura: call.opening, variables: call.variables }), /simulad/i);
  await answer(id);
  assert.equal((await post(`/api/llamadas/${id}/herramientas/confirmar_recordatorio`)).status, 200);
  const finished = await state();
  assert.equal(finished.llamadas.find(c => c.id === id).outcome.estado, "confirmado");
  assert.deepEqual(finished.workers, workers);
  assert.equal((await post("/api/llamadas", attendance("A06", "T07"))).status, 409);
  assert.equal((await post("/api/llamadas", attendance("A03"))).status, 409);
});

test("Juanito's call opens with the pending marks and no simulation label", async () => {
  const response = await post("/api/llamadas", attendance("A11"));
  assert.equal(response.status, 200);
  assert.equal(response.json.simulado, true);
  const call = (await state()).llamadas.find(c => c.id === response.json.llamada_id);
  assert.match(call.opening, /revisé la tarja y vi que Ana Leiva y José Soto no han marcado hoy\./);
  assert.equal(call.hechos.chip, "Tarja");
  assert.doesNotMatch(JSON.stringify({ hechos: call.hechos, apertura: call.opening, variables: call.variables }), /simulad/i);
});

test("the attendance QR follows the default transport when both real transports are available", async () => {
  await authorizePhone();
  process.env.ELEVENLABS_API_KEY = KEY;
  process.env.ELEVENLABS_AGENT_ID = "agent_web";
  process.env.ELEVENLABS_PHONE_AGENT_ID = "agent_telefono";
  process.env.ELEVENLABS_PHONE_NUMBER_ID = "phone_fixture";
  process.env.LLAMADA_NUMBER_A06 = "+12025550106";
  const info = await get("/api/llamadas/estado");
  assert.equal(info.json.telefono_por_defecto, false);
  const body = ringMode(info.json);
  assert.equal(body.ensayo, false);
  const result = await post("/api/llamadas/ejemplos/marcaje-pedro", { ensayo: body.ensayo });
  assert.equal(result.status, 200);
  assert.equal(result.json.transporte, "webrtc");
  assert.equal(result.json.simulado, false);
  assert.equal(dialedNumber, undefined);
});

test("a worker number routes only their reminder to the authorized phone; otherwise it goes to the capataz", async () => {
  process.env.LLAMADA_NUMBER_T12 = "+12025550112";
  let response = await post("/api/llamadas", attendance("A06", "T12"));
  assert.equal(response.status, 200);
  assert.equal(response.json.transporte, "webrtc");
  assert.equal((await state()).llamadas.at(-1).to_id, "A06");
  await authorizePhone();
  process.env.ELEVENLABS_API_KEY = KEY;
  process.env.ELEVENLABS_PHONE_AGENT_ID = "agent_telefono";
  process.env.ELEVENLABS_PHONE_NUMBER_ID = "phone_fixture";
  process.env.LLAMADA_NUMBER_A06 = "+12025550106";
  process.env.LLAMADA_TRANSPORTE = "telefono";
  response = await post("/api/llamadas", { ...attendance("A06", "T12"), to_number: "+12025550199" });
  assert.equal(response.status, 403);
  assert.equal(dialedNumber, undefined);
  response = await post("/api/llamadas", attendance("A06", "T12"));
  assert.equal(response.status, 200);
  assert.equal(response.json.transporte, "telefono");
  assert.equal(dialedNumber, process.env.LLAMADA_NUMBER_T12);
  let call = (await state()).llamadas.at(-1);
  assert.equal(call.to_id, "T12");
  assert.match(call.opening, /revisé la tarja y vi que falta tu marcaje de hoy\./);
  assert.equal(call.variables.apertura, call.opening);
  assert.doesNotMatch(JSON.stringify({ hechos: call.hechos, apertura: call.opening, variables: call.variables }), /simulad/i);
  assert.ok(!call.opening.includes((await state()).workers.find(w => w.id === "T13").name));
  response = await post("/api/llamadas", attendance("A06", "T13"));
  assert.equal(response.status, 200);
  assert.equal(response.json.transporte, "telefono");
  assert.equal(dialedNumber, process.env.LLAMADA_NUMBER_A06);
  call = (await state()).llamadas.at(-1);
  assert.equal(call.to_id, "A06");
  assert.ok(call.opening.includes((await state()).workers.find(w => w.id === "T13").name));
});

test("a pending WhatsApp photo offers a reminder, falls back to the capataz, and dials only the authorized worker number", async () => {
  const { json } = await get("/api/llamadas/marcajes");
  assert.deepEqual(json.fotos, [{ capataz_id: "A06", id: "T16", nombre: "Daniel Toribio" }]);
  const photo = { ...attendance("A06", "T16"), motivo: "foto_pendiente" };
  assert.equal((await post("/api/llamadas", { ...photo, contexto: { worker_id: "T12" } })).status, 409);
  let response = await post("/api/llamadas", photo);
  assert.equal(response.status, 200);
  assert.equal(response.json.transporte, "webrtc");
  assert.equal(response.json.destinatario, "Pedro Vidal");
  assert.deepEqual(response.json.derivacion, { trabajador: "Daniel Toribio", motivo: "sin_numero" });
  let call = (await state()).llamadas.at(-1);
  assert.equal(call.to_id, "A06");
  assert.match(call.opening, /Daniel Toribio.*grupo de WhatsApp/);
  await answer(call.id);
  const workers = (await state()).workers;
  assert.equal((await post(`/api/llamadas/${call.id}/herramientas/confirmar_recordatorio`)).status, 200);
  assert.deepEqual((await state()).workers, workers);

  await authorizePhone();
  process.env.ELEVENLABS_API_KEY = KEY;
  process.env.ELEVENLABS_PHONE_AGENT_ID = "agent_telefono";
  process.env.ELEVENLABS_PHONE_NUMBER_ID = "phone_fixture";
  process.env.LLAMADA_TRANSPORTE = "telefono";
  process.env.LLAMADA_NUMBER_T16 = "+12025550116";
  response = await post("/api/llamadas", photo);
  assert.equal(response.status, 200);
  assert.equal(response.json.transporte, "telefono");
  assert.equal(dialedNumber, process.env.LLAMADA_NUMBER_T16);
  call = (await state()).llamadas.at(-1);
  assert.equal(call.to_id, "T16");
  assert.match(call.opening, /Hola, Daniel.*tu foto del avance de hoy en el grupo de WhatsApp.*¿Me la puedes mandar\?/);
  assert.doesNotMatch(JSON.stringify({ apertura: call.opening, variables: call.variables, hechos: call.hechos }), /simulad|simulación/i);
  assert.equal(response.json.destinatario, "Daniel Toribio");
  assert.equal(response.json.derivacion, undefined);
  const rehearsal = await post("/api/llamadas", { ...photo, ensayo: true });
  assert.equal(rehearsal.json.transporte, "webrtc");
  assert.equal(rehearsal.json.destinatario, "Pedro Vidal");
  assert.deepEqual(rehearsal.json.derivacion, { trabajador: "Daniel Toribio", motivo: "telefonia_no_disponible" });
});

test("without the key the token route reports the browser fallback", async () => {
  const { json } = await post("/api/llamadas/ejemplos/incidencia");
  assert.equal(json.simulado, true);
  await answer(json.llamada_id);
  const token = await get(`/api/llamadas/${json.llamada_id}/token`);
  assert.equal(token.status, 200);
  assert.equal(token.json.simulado, true);
  assert.equal(token.json.conversationToken, undefined);
});

test("the QR offers the urgent zone example and the crew picker has seeded demo data", async () => {
  const { json: options } = await get("/api/llamadas/marcajes");
  assert.ok(options.zonas.includes("Oficina 7"));
  assert.ok(options.trabajadores.some(w => w.id === "T16" && w.capataz_id === "A06"));
  assert.deepEqual(options.variantes.map(v => v.id), ["inmediato_sin_video", "grabar_recorrido", "revision_con_video"]);
  const { json: status } = await get("/api/llamadas/estado");
  assert.ok(status.ejemplos.some(e => e.id === "zona-inmediata"));
  const ring = await post("/api/llamadas/ejemplos/zona-inmediata", { ensayo: true });
  assert.equal(ring.status, 200);
  assert.equal(ring.json.simulado, true);
  const call = (await state()).llamadas.find(c => c.id === ring.json.llamada_id);
  assert.match(call.variables.apertura, /ahora mismo a Oficina 7/);
});

test("the QR rings the worker when only their phone is ready and web voice is unavailable", async () => {
  await authorizePhone();
  process.env.ELEVENLABS_API_KEY = KEY;
  process.env.ELEVENLABS_PHONE_AGENT_ID = "agent_telefono";
  process.env.ELEVENLABS_PHONE_NUMBER_ID = "phone_fixture";
  process.env.LLAMADA_TRANSPORTE = "telefono";
  process.env.LLAMADA_NUMBER_T16 = "not-an-authorized-number";
  const unavailable = await get("/api/llamadas/estado");
  assert.equal(unavailable.json.telefono, false);
  assert.equal(ringMode(unavailable.json).ensayo, true);

  process.env.LLAMADA_NUMBER_T16 = "+12025550116";
  const { json: info } = await get("/api/llamadas/estado");
  assert.equal(info.webrtc_real, false);
  assert.equal(info.telefono, true);
  assert.equal(info.telefono_por_defecto, true);
  const { ensayo } = ringMode(info);
  assert.equal(ensayo, false);
  const result = await post("/api/llamadas/ejemplos/zona-inmediata", { ensayo });
  assert.equal(result.status, 200);
  assert.equal(result.json.transporte, "telefono");
  assert.equal(result.json.simulado, false);
  assert.equal(result.json.destinatario, "Daniel Toribio");
  assert.equal(dialedNumber, process.env.LLAMADA_NUMBER_T16);
});

test("a zone dispatch uses the authorized worker number or their capataz's number", async () => {
  await authorizePhone();
  process.env.ELEVENLABS_API_KEY = KEY;
  process.env.ELEVENLABS_PHONE_AGENT_ID = "agent_telefono";
  process.env.ELEVENLABS_PHONE_NUMBER_ID = "phone_fixture";
  process.env.LLAMADA_TRANSPORTE = "telefono";
  process.env.LLAMADA_NUMBER_T16 = "+12025550116";
  process.env.LLAMADA_NUMBER_A06 = "+12025550106";
  const invocation = { to_actor_id: "A06", motivo: "dirigirse_a_zona", contexto: {
    worker_id: "T16", zona: "Oficina 7", variante: "grabar_recorrido",
  } };
  const invalid = await post("/api/llamadas", { ...invocation, contexto: { ...invocation.contexto, zona: " " } });
  assert.equal(invalid.status, 400);
  assert.equal(dialedNumber, undefined);
  const direct = await post("/api/llamadas", invocation);
  assert.equal(direct.status, 200);
  assert.equal(direct.json.transporte, "telefono");
  assert.equal(direct.json.destinatario, "Daniel Toribio");
  assert.equal(direct.json.derivacion, undefined);
  assert.equal(dialedNumber, process.env.LLAMADA_NUMBER_T16);
  let call = (await state()).llamadas.at(-1);
  assert.match(call.opening, /Hola, Daniel.*tu video.*ahora por Oficina 7.*grabar.*video del recorrido/);
  assert.match(call.variables.pregunta, /Puedes ir ahora/);

  delete process.env.LLAMADA_NUMBER_T16;
  const fallback = await post("/api/llamadas", { ...invocation, contexto: { ...invocation.contexto, variante: "revision_con_video" } });
  assert.equal(fallback.status, 200);
  assert.equal(fallback.json.transporte, "telefono");
  assert.equal(fallback.json.destinatario, "Pedro Vidal");
  assert.equal(fallback.json.derivacion.motivo, "sin_numero");
  assert.equal(dialedNumber, process.env.LLAMADA_NUMBER_A06);
  call = (await state()).llamadas.at(-1);
  assert.match(call.opening, /Hola, Pedro.*Daniel Toribio.*ahora mismo a Oficina 7.*video de respaldo/);
});

test("with the key the browser gets a token and never the key, also when ElevenLabs fails", async () => {
  process.env.ELEVENLABS_API_KEY = KEY;
  await authorizePhone();
  process.env.ELEVENLABS_AGENT_ID = "agent_prueba";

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
  process.env.ELEVENLABS_PHONE_AGENT_ID = "agent_telefono";
  process.env.ELEVENLABS_PHONE_NUMBER_ID = "phone_fixture";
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
  assert.equal(dialRequest.path, "/v1/convai/sip-trunk/outbound-call");
  assert.equal(dialRequest.body.async, true);
  assert.equal(dialRequest.body.agent_id, "agent_telefono");
  assert.equal(dialRequest.body.agent_phone_number_id, "phone_fixture");
  assert.equal(dialRequest.body.telephony_call_config.ringing_timeout_secs, 40);
  assert.equal(dialRequest.body.conversation_initiation_client_data.dynamic_variables.llamada_id, res.json.llamada_id);
  const dialed = (await state()).llamadas[0];
  assert.equal(dialed.celular, "0101");
  assert.equal(dialed.transport_ref.conversation_id, "conv_tel");
  assert.ok(!(await get("/api/state")).raw.includes(process.env.LLAMADA_NUMBER_A02), "the full number reaches the screens");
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

async function phoneSetup() {
  process.env.ELEVENLABS_API_KEY = KEY;
  await authorizePhone();
  process.env.ELEVENLABS_PHONE_AGENT_ID = "agent_telefono";
  process.env.ELEVENLABS_PHONE_NUMBER_ID = "phone_fixture";
  process.env.LLAMADA_NUMBER_A02 = "+56912345678";
  process.env.LLAMADA_WEBHOOK_TOKEN = TOKEN;
}
async function webhook(path, body, token = TOKEN) {
  const res = await fetch(base + path, {
    method: "POST", headers: { "content-type": "application/json", ...(token && { "x-torre-token": token }) }, body: JSON.stringify(body || {}),
  });
  const raw = await res.text();
  return { status: res.status, raw, json: JSON.parse(raw) };
}
const ADICIONAL_CALL = {
  transporte: "telefono", to_actor_id: "A02", motivo: "posible_adicional",
  contexto: { adicional_message_id: "M16" }, acciones_permitidas: ["registrar_adicional", "descartar", "pedir_evidencia"],
};

test("a failed SIP dial reports ElevenLabs' message without secrets and closes the call", async () => {
  await phoneSetup();
  process.env.SIP_TRUNK_PASSWORD = "clave-sip-de-prueba";
  dialReply = { success: false, message: `SIP 403 Forbidden for user torre password=${process.env.SIP_TRUNK_PASSWORD} key ${KEY}`, conversation_id: null, sip_call_id: null };
  try {
    const res = await post("/api/llamadas", ADICIONAL_CALL);
    assert.equal(res.status, 502);
    assert.match(res.json.error, /no pudo hacer la llamada: SIP 403 Forbidden/);
    for (const secret of [KEY, process.env.SIP_TRUNK_PASSWORD]) assert.ok(!res.raw.includes(secret));
    assert.equal((await state()).llamadas[0].status, "terminada");
  } finally {
    delete process.env.SIP_TRUNK_PASSWORD;
  }
});

test("an unconfirmed SIP dial is not returned as a successful phone call", async () => {
  await phoneSetup();
  dialReply = {};
  const res = await post("/api/llamadas", ADICIONAL_CALL);
  assert.equal(res.status, 502);
  assert.match(res.json.error, /no confirmó el inicio/);
  assert.equal((await state()).llamadas[0].status, "terminada");
});

test("the action webhook needs the torre token and runs only allowed tools of a phone call", async () => {
  await phoneSetup();
  const { json } = await post("/api/llamadas", ADICIONAL_CALL);
  const path = "/api/llamadas/telefono/registrar_adicional";
  const body = { llamada_id: json.llamada_id, message_id: "M16" };

  delete process.env.LLAMADA_WEBHOOK_TOKEN;
  assert.equal((await webhook(path, body)).status, 404);
  process.env.LLAMADA_WEBHOOK_TOKEN = TOKEN;
  assert.equal((await webhook(path, body, null)).status, 401);
  assert.equal((await webhook(path, body, TOKEN.replace(/.$/, "x"))).status, 401);
  assert.equal((await state()).adicionales.length, 0);

  assert.equal((await webhook("/api/llamadas/telefono/confirmar_accion", { llamada_id: json.llamada_id, finding_id: "x" })).status, 403);
  assert.equal((await webhook("/api/llamadas/telefono/borrar_todo", { llamada_id: json.llamada_id })).status, 400);
  const ok = await webhook(path, body);
  assert.equal(ok.status, 200);
  assert.equal(ok.json.ok, true);
  assert.match(ok.json.resultado, /respaldo N° 07/);
  assert.equal((await webhook(path, body)).status, 409);
  const call = (await state()).llamadas.find((c) => c.id === json.llamada_id);
  assert.equal(call.decisiones.length, 1);
  assert.equal(call.outcome.destacado, "Respaldo N° 07");
  assert.equal((await state()).adicionales.length, 1);

  const web = await post("/api/llamadas/ejemplos/incidencia", { ensayo: true });
  assert.equal((await webhook("/api/llamadas/telefono/confirmar_accion", { llamada_id: web.json.llamada_id })).status, 409);
});

test("a known number calling the torre opens a llamada about its most urgent pending item", async () => {
  await phoneSetup();
  const res = await webhook("/api/llamadas/telefono/inicio", {
    caller_id: "+56 9 1234 5678", agent_id: "agent_telefono", called_number: "+56229999999", call_sid: "sip_in", conversation_id: "conv_in",
  });
  assert.equal(res.status, 200);
  assert.equal(res.json.type, "conversation_initiation_client_data");
  const vars = res.json.dynamic_variables;
  const keys = ["obra", "destinatario", "motivo", "apertura", "hechos", "acciones", "pregunta", "llamada_id"];
  for (const k of keys) assert.ok(typeof vars[k] === "string" && vars[k], `missing variable ${k}`);
  assert.match(vars.apertura, /^Hola, \S+, habla la torre de control de .+ Tienes \d+ pendientes?; el más urgente es /);
  const call = (await state()).llamadas.find((c) => c.id === vars.llamada_id);
  assert.equal(call.to_id, "A02");
  assert.equal(call.direccion, "entrante");
  assert.equal(call.transporte, "telefono");
  assert.equal(call.celular, "5678");
  assert.equal(call.transport_ref.conversation_id, "conv_in");
  assert.ok(call.acciones.length);

  const { tool, args } = call.botones.si;
  const decided = await webhook(`/api/llamadas/telefono/${tool}`, { ...args, llamada_id: call.id });
  assert.equal(decided.status, 200);
  assert.ok((await state()).llamadas.find((c) => c.id === call.id).outcome);
});

test("an unknown number or a bad token gets no llamada and no data of the obra", async () => {
  await phoneSetup();
  const obra = (await state()).meta.obra.name;
  const bad = await webhook("/api/llamadas/telefono/inicio", { caller_id: "+56912345678", conversation_id: "c1" }, "otro-token");
  assert.equal(bad.status, 401);
  const unknown = await webhook("/api/llamadas/telefono/inicio", { caller_id: "+56987654321", conversation_id: "c2" });
  assert.equal(unknown.status, 200);
  assert.match(unknown.json.dynamic_variables.apertura, /No reconozco este número/);
  assert.ok(!unknown.raw.includes(obra));
  assert.equal((await state()).llamadas.length, 0);
});

test("LLAMADA_TRANSPORTE=telefono sends a call without transporte to the configured cell phone", async () => {
  await phoneSetup();
  const invocation = { to_actor_id: "A02", motivo: "posible_adicional", contexto: { adicional_message_id: "M16" }, acciones_permitidas: ["registrar_adicional", "descartar"] };
  assert.equal((await post("/api/llamadas", invocation)).json.transporte, "webrtc");
  process.env.LLAMADA_TRANSPORTE = "telefono";
  assert.equal((await post("/api/llamadas", invocation)).json.transporte, "telefono");
  assert.equal(dialedNumber, "+56912345678");
  assert.equal((await post("/api/llamadas", { ...invocation, ensayo: true })).json.transporte, "webrtc");
  delete process.env.LLAMADA_NUMBER_A02;
  assert.equal((await post("/api/llamadas", invocation)).json.transporte, "webrtc");
});

test("the big screen rings the cell phone when only the SIP phone is set up", async () => {
  await phoneSetup();
  process.env.LLAMADA_TRANSPORTE = "telefono";
  const info = (await get("/api/llamadas/estado")).json;
  assert.equal(info.telefono, true);
  const { ensayo } = ringMode(info);
  const rang = await post("/api/llamadas/ejemplos/adicional", { ensayo });
  assert.equal(rang.status, 200);
  assert.equal(rang.json.transporte, "telefono");
  assert.equal(rang.json.simulado, false);
  assert.equal(dialedNumber, "+56912345678");
});

test("ensayo is decided per channel: web voice only, phone only, neither, or asked for", () => {
  assert.deepEqual(ringMode({ webrtc_real: true, telefono_por_defecto: false }), { ensayo: false, canToggle: true });
  assert.deepEqual(ringMode({ webrtc_real: false, telefono_por_defecto: true }), { ensayo: false, canToggle: true });
  assert.deepEqual(ringMode({ webrtc_real: false, telefono: true, telefono_por_defecto: false }), { ensayo: true, canToggle: false });
  assert.deepEqual(ringMode({ webrtc_real: true, telefono_por_defecto: true }, { ensayoParam: true }), { ensayo: true, canToggle: true });
});
