// The phone setup against a fake ElevenLabs: configuring twice must update instead of duplicating,
// and the follow-up must move a call through sonando, en curso and terminada with its transcript.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createStore } from "../store/store.mjs";
import { buildSeed } from "../store/seed.mjs";
import { CONFIG, ElevenLabsError, outboundCall } from "./agente.mjs";
import { configurePhone, followPhoneCall } from "./telefono.mjs";

const KEY = "sk_test_esta_llave_no_sale_42";
const ENV = {
  ELEVENLABS_API_KEY: KEY, LLAMADA_PUBLIC_URL: "https://torre.example.com/", LLAMADA_WEBHOOK_TOKEN: "torre-token-de-prueba-0123456789",
  SIP_TRUNK_ADDRESS: "sip:pbx.zadarma.com", SIP_TRUNK_USERNAME: "123456-100", SIP_TRUNK_PASSWORD: "clave-sip-de-prueba",
  SIP_TRUNK_NUMBER: "+56229999999",
};

let fake;
let requests;
let replies;
before(async () => {
  fake = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    requests.push({ method: req.method, path: req.url, body: body ? JSON.parse(body) : null });
    const reply = replies(req.method, req.url);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(reply));
  });
  await new Promise((r) => fake.listen(0, "127.0.0.1", r));
  process.env.ELEVENLABS_API_BASE = `http://127.0.0.1:${fake.address().port}`;
});
after(() => { fake.closeAllConnections(); fake.close(); });
beforeEach(() => {
  requests = [];
  let n = 0;
  replies = (method, path) => {
    n += 1;
    if (path === "/v1/convai/secrets") return { type: "stored", secret_id: "sec_1", name: "torre_webhook_token" };
    if (path === "/v1/convai/tools") return { id: `tool_${n}` };
    if (path.startsWith("/v1/convai/agents")) return { agent_id: "agent_tel" };
    if (path === "/v1/convai/phone-numbers") return { phone_number_id: "phnum_1" };
    return {};
  };
  process.env.ELEVENLABS_API_KEY = KEY;
  delete process.env.ELEVENLABS_PHONE_PROVIDER;
});

test("configuring the phone creates everything once and the second run only updates", async () => {
  const file = join(mkdtempSync(join(tmpdir(), "torre-")), "elevenlabs.json");
  writeFileSync(file, JSON.stringify({ agent_id: "agent_web", tool_ids: { descartar: "tool_web" } }));

  const first = await configurePhone({ env: ENV, file });
  const created = requests.filter((r) => r.method === "POST").map((r) => r.path);
  assert.deepEqual(created, [
    "/v1/convai/secrets", ...CONFIG.tools.map(() => "/v1/convai/tools"), "/v1/convai/agents/create", "/v1/convai/phone-numbers",
  ]);
  const tool = requests.find((r) => r.path === "/v1/convai/tools").body.tool_config;
  assert.equal(tool.type, "webhook");
  assert.equal(tool.name, CONFIG.tools[0].name);
  assert.equal(tool.api_schema.url, `https://torre.example.com/api/llamadas/telefono/${CONFIG.tools[0].name}`);
  assert.deepEqual(tool.api_schema.request_headers, { "x-torre-token": { secret_id: "sec_1" } });
  assert.deepEqual(tool.api_schema.request_body_schema.properties.llamada_id, { type: "string", dynamic_variable: "llamada_id" });
  assert.ok(tool.api_schema.request_body_schema.required.includes("llamada_id"));

  const agent = requests.find((r) => r.path === "/v1/convai/agents/create").body;
  assert.equal(agent.conversation_config.agent.prompt.built_in_tools.voicemail_detection.params.system_tool_type, "voicemail_detection");
  assert.equal(agent.platform_settings.overrides.enable_conversation_initiation_client_data_from_webhook, true);
  assert.equal(agent.platform_settings.workspace_overrides.conversation_initiation_client_data_webhook.url, "https://torre.example.com/api/llamadas/telefono/inicio");

  const number = requests.find((r) => r.path === "/v1/convai/phone-numbers").body;
  assert.equal(number.provider, "sip_trunk");
  assert.equal(number.agent_id, "agent_tel");
  assert.equal(number.outbound_trunk_config.address, "pbx.zadarma.com");
  assert.equal(number.outbound_trunk_config.transport, "tcp");
  assert.equal(number.inbound_trunk_config.media_encryption, "allowed");
  assert.equal(number.inbound_trunk_config.credentials, undefined);

  const saved = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(saved.agent_id, "agent_web", "the WebRTC agent id was overwritten");
  assert.equal(saved.phone_agent_id, "agent_tel");
  assert.equal(saved.phone_number_id, "phnum_1");
  assert.equal(saved.secret_id, "sec_1");
  assert.ok(!readFileSync(file, "utf8").includes(ENV.LLAMADA_WEBHOOK_TOKEN));
  assert.ok(!readFileSync(file, "utf8").includes(ENV.SIP_TRUNK_PASSWORD));

  requests = [];
  const second = await configurePhone({ env: ENV, file });
  assert.deepEqual(requests.filter((r) => r.method === "POST"), []);
  assert.equal(requests.filter((r) => r.method === "PATCH").length, 1 + CONFIG.tools.length + 2);
  assert.deepEqual(second.webhook_tool_ids, first.webhook_tool_ids);
});

test("configuring the phone lists every missing variable and calls nothing", async () => {
  const file = join(mkdtempSync(join(tmpdir(), "torre-")), "elevenlabs.json");
  const { SIP_TRUNK_PASSWORD, LLAMADA_PUBLIC_URL, ...partial } = ENV;
  await assert.rejects(configurePhone({ env: { ...partial, LLAMADA_WEBHOOK_TOKEN: "corto" }, file }), (err) =>
    err instanceof ElevenLabsError && /falta LLAMADA_PUBLIC_URL/.test(err.message) && /falta SIP_TRUNK_PASSWORD/.test(err.message)
      && /24 caracteres/.test(err.message) && !err.message.includes(KEY));
  assert.equal(requests.length, 0);
});

test("with the twilio provider the call goes to the twilio route without async", async () => {
  process.env.ELEVENLABS_PHONE_PROVIDER = "twilio";
  replies = () => ({ success: true, conversation_id: "conv_tw", callSid: "CA1" });
  const r = await outboundCall({ to_number: "+56912345678", dynamic_variables: { llamada_id: "x" } });
  assert.deepEqual(r, { conversation_id: "conv_tw", call_ref: "CA1" });
  assert.equal(requests[0].path, "/v1/convai/twilio/outbound-call");
  assert.equal(requests[0].body.async, undefined);
});

function phoneCall(store, patch = {}) {
  return store.insert("llamadas", {
    to_id: "A02", to_nombre: "Andrés", transporte: "telefono", direccion: "saliente", status: "sonando",
    transcript: [], decisiones: [], outcome: null, transport_ref: { conversation_id: "conv_1" }, ...patch,
  });
}

function scripted(sequence) {
  let i = 0;
  const seen = [];
  const fetchImpl = async (url) => {
    seen.push(url);
    const body = sequence[Math.min(i++, sequence.length - 1)];
    return { ok: true, json: async () => body };
  };
  return { fetchImpl, seen };
}

test("the follow-up moves a phone call from sonando to en curso to terminada with its transcript", async () => {
  const store = createStore({ persist: false });
  store.replace(buildSeed());
  const call = phoneCall(store);
  const statuses = [];
  store.on((ev) => { if (ev.table === "llamadas") statuses.push(ev.row.status); });
  const { fetchImpl, seen } = scripted([
    { status: "initiated", transcript: [] },
    { status: "in-progress", transcript: [{ role: "agent", message: "Hola, Andrés." }, { role: "agent", message: null }] },
    { status: "in-progress", transcript: [{ role: "agent", message: "Hola, Andrés." }, { role: "user", message: "Sí, regístralo." }] },
    { status: "done", transcript: [{ role: "agent", message: "Hola, Andrés." }, { role: "user", message: "Sí, regístralo." }], metadata: { phone_call: { type: "sip_trunking", call_result: "answered" } } },
  ]);
  let clock = 0;
  const ended = await followPhoneCall(store, call.id, { fetchImpl, now: () => clock, sleep: async (ms) => { clock += ms; } });
  assert.equal(ended.status, "terminada");
  assert.deepEqual([...new Set(statuses)], ["en_curso", "terminada"]);
  assert.deepEqual(ended.transcript.map((l) => [l.who, l.text]), [["agente", "Hola, Andrés."], ["persona", "Sí, regístralo."]]);
  assert.equal(ended.transcript[0].at, new Date(4000).toISOString());
  assert.equal(ended.call_result, "answered");
  assert.equal(seen.length, 4);
  assert.match(seen[0], /\/v1\/convai\/conversations\/conv_1$/);
});

test("an unanswered call ends with its call_result and a silent conversation ends at the time limit", async () => {
  const store = createStore({ persist: false });
  store.replace(buildSeed());
  let clock = 0;
  const sleep = async (ms) => { clock += ms; };
  const missed = phoneCall(store);
  const r = await followPhoneCall(store, missed.id, {
    fetchImpl: scripted([{ status: "failed", transcript: [], metadata: { phone_call: { call_result: "no_answer" } } }]).fetchImpl, now: () => clock, sleep,
  });
  assert.equal(r.status, "terminada");
  assert.equal(r.call_result, "no_answer");

  const stuck = phoneCall(store);
  const { fetchImpl, seen } = scripted([{ status: "initiated", transcript: [] }]);
  const s = await followPhoneCall(store, stuck.id, { fetchImpl, now: () => clock, sleep, maxMs: 10_000 });
  assert.equal(s.status, "terminada");
  assert.ok(s.seguimiento_error);
  assert.ok(seen.length <= 5);
});
