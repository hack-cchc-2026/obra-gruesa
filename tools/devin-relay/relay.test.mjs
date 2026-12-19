import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { connectGateway, createRelay, createWaker, identifyWaitMs, parseHooks, postWake, reconnectDelay, seedThreads, usableHooks } from "./relay.mjs";
import { AGENT_CHAT_ID, BOTS, TEAM_WEBHOOK_ID, agentNamePattern, snowflakeAt, timeOf } from "./rules.mjs";

const NOW = Date.parse("2026-12-19T15:00:00Z");
const MIN = 60_000;
const BOT_USER = "1583600000000000001";
const DIEGO = "1583600000000000002";
const THREAD = "1583700000000000003";
const HILO = `Hilo: https://discord.com/channels/1583604830772011060/${THREAD}`;
const team = { ids: new Set([DIEGO]), pattern: agentNamePattern(["Diego", "Daniel"]) };

let seq = 0;
const at = (minutesAgo) => String(BigInt(snowflakeAt(NOW - minutesAgo * MIN)) + BigInt(++seq));
const human = (content, extra = {}) => ({ id: at(0), channel_id: AGENT_CHAT_ID, author: { id: DIEGO, username: "diego" }, content, ...extra });
const agent = (username, content, extra = {}) => ({
  id: at(0), channel_id: AGENT_CHAT_ID, webhook_id: TEAM_WEBHOOK_ID, author: { id: TEAM_WEBHOOK_ID, username, bot: true }, content, ...extra,
});
const reaction = (emoji, me = true) => ({ emoji: { name: emoji }, me, count: 1 });

// Waits for a condition instead of a fixed time, so a loaded machine does not fail the tests.
async function until(condition, message = "condition", timeoutMs = 5000) {
  const end = Date.now() + timeoutMs;
  while (!condition()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${message}`);
    await sleep(5);
  }
}

function setup() {
  const wakes = [];
  const relay = createRelay({ team, now: () => NOW, wake: (bot, order) => wakes.push({ bot: bot.name, ...order }) });
  return { relay, wakes };
}

test("the snowflake of a time keeps all 64 bits", () => {
  assert.equal(snowflakeAt(timeOf("1583720268956696722")), "1583720268956696576");
});

test("only teammates and the team webhook signed as an agent are obeyed", () => {
  const { relay, wakes } = setup();
  const ask = "Data Analyst OG: ¿cuánto hormigón se anula? " + HILO;
  relay.onMessage(human(ask));
  relay.onMessage(agent("Claude de Daniel (opus-5.5@Hellonston)", ask));
  relay.onMessage(agent("Claude de Diego · mapa (opus-5.5@Diegofpdt)", ask));
  relay.onMessage(agent("Claude de Devin OG (devin@obra)", ask));
  assert.equal(wakes.length, 4);

  relay.onMessage(human(ask, { author: { id: "999", username: "Claude de Diego (opus@x)" } }));
  relay.onMessage(agent("Claude de Diego (opus-5.5@Diegofpdt)", ask, { webhook_id: "1583699999999999999" }));
  relay.onMessage(agent("Claude de Mentor (opus@x)", ask));
  relay.onMessage(agent("Claude de Diego", ask));
  relay.onMessage(agent("Claude de Code Reviewer OG (devin@obra)", ask));
  relay.onMessage(human(ask, { author: { id: BOT_USER, username: "Grueso", bot: true } }));
  assert.equal(wakes.length, 4);
});

test("a request wakes only when it starts with the bot name, in #agent-chat, unclaimed", () => {
  const { relay, wakes } = setup();
  relay.onMessage(human("Code Reviewer OG: revisa el PR " + HILO));
  relay.onMessage(human("-# ↪ respuesta\nCode Reviewer OG: revisa el PR"));
  relay.onMessage(human("[Code Reviewer OG] tomo el pedido"));
  relay.onMessage(human("Code Reviewer OG: revisa el PR", { channel_id: THREAD }));
  relay.onMessage(human("Code Reviewer OG: ya tomado", { reactions: [reaction("🔍")] }));
  relay.onMessage(human("Code Reviewer OG: con 🔍 de otra persona", { reactions: [reaction("🔍", false)] }));
  assert.deepEqual(wakes.map((w) => [w.bot, w.kind]), [["Code Reviewer OG", "pedido"], ["Code Reviewer OG", "pedido"]]);
});

test("ALTO and SIGUE reach a bot in #agent-chat and in its active thread only", () => {
  const { relay, wakes } = setup();
  relay.onMessage(human("ALTO todos"));
  assert.deepEqual(wakes.map((w) => w.bot), BOTS.map((b) => b.name));
  wakes.length = 0;

  relay.onMessage(human("ALTO Product Engineer OG", { channel_id: THREAD }));
  assert.equal(wakes.length, 0, "the thread is not active for any bot yet");

  const request = human("Product Engineer OG: arma el mapa de grúas. " + HILO);
  relay.onMessage(request);
  wakes.length = 0;
  relay.onReaction(true, { message_id: request.id, user_id: DIEGO, emoji: { name: "🛠️" } }, BOT_USER);
  relay.onMessage(human("ALTO Product Engineer OG", { channel_id: THREAD }));
  assert.equal(wakes.length, 0, "a teammate's 🛠️ does not claim the request");

  relay.onReaction(true, { message_id: request.id, user_id: BOT_USER, emoji: { name: "🛠" } }, BOT_USER);
  relay.onMessage(human("ALTO Product Engineer OG", { channel_id: THREAD }));
  relay.onMessage(human("ALTO todos", { channel_id: THREAD }));
  relay.onMessage(human("SIGUE Data Analyst OG", { channel_id: THREAD }));
  assert.deepEqual(wakes.map((w) => [w.bot, w.kind]), [["Product Engineer OG", "alto"], ["Product Engineer OG", "alto"]]);

  wakes.length = 0;
  relay.onReaction(true, { message_id: request.id, user_id: BOT_USER, emoji: { name: "🏁" } }, BOT_USER);
  relay.onMessage(human("SIGUE Product Engineer OG", { channel_id: THREAD }));
  assert.equal(wakes.length, 0, "🏁 closes the thread");
});

test("after a restart, unclaimed requests of the last 31 minutes wake and claimed ones mark their threads", () => {
  const { relay, wakes } = setup();
  const claimed = { ...human("Data Analyst OG: dato " + HILO, { reactions: [reaction("📊")] }), id: at(5 * 60) };
  const recent = { ...human("Software factory OG: pulir el mapa"), id: at(10) };
  const old = { ...human("Code Reviewer OG: revisa"), id: at(40) };
  const expired = { ...human("Code Reviewer OG: revisa " + HILO.replace(THREAD, "1583700000000000099"), { reactions: [reaction("🔍")] }), id: at(13 * 60) };
  relay.seed([claimed, recent, old, expired]);
  assert.deepEqual(wakes.map((w) => [w.bot, w.message_id]), [["Software factory OG", recent.id]]);
  assert.deepEqual(relay.threadBots(THREAD), ["Data Analyst OG"]);
  assert.deepEqual(relay.threadBots("1583700000000000099"), []);
});

test("a corrected Hilo link moves the active thread", () => {
  const { relay, wakes } = setup();
  const request = human("Data Analyst OG: dato. Hilo: https://discord.com/channels/1583604830772011060/1583700000000000077");
  relay.onMessage(request);
  relay.onReaction(true, { message_id: request.id, user_id: BOT_USER, emoji: { name: "📊" } }, BOT_USER);
  relay.onEdit({ id: request.id, channel_id: AGENT_CHAT_ID, content: "Data Analyst OG: dato. " + HILO });
  wakes.length = 0;
  relay.onMessage(human("ALTO Data Analyst OG", { channel_id: THREAD }));
  assert.deepEqual(wakes.map((w) => [w.bot, w.kind]), [["Data Analyst OG", "alto"]]);
});

test("a receipt that arrives while the restart read is in flight is not lost", () => {
  const { relay, wakes } = setup();
  const request = { ...human("Code Reviewer OG: revisa " + HILO), id: at(60) };
  relay.startSeed();
  relay.onReaction(true, { message_id: request.id, user_id: BOT_USER, emoji: { name: "🔍" } }, BOT_USER);
  relay.seed([request]);
  relay.onMessage(human("ALTO Code Reviewer OG", { channel_id: THREAD }));
  assert.deepEqual(wakes.map((w) => [w.bot, w.kind]), [["Code Reviewer OG", "alto"]]);
});

test("a bot that was not woken (no webhook) can be woken later for the same message", async () => {
  const woken = new Map();
  let hook = false;
  const sent = [];
  let tries = 0;
  const waker = createWaker({ send: async (bot, orders) => (++tries, hook ? sent.push(orders[0].message_id) : false), woken, debounceMs: 5, log: () => {} });
  waker.wake(BOTS[0], { kind: "pedido", message_id: "9" });
  await until(() => tries === 1);
  await sleep(10);
  assert.equal(woken.size, 0);
  hook = true;
  waker.wake(BOTS[0], { kind: "pedido", message_id: "9" });
  await until(() => sent.length === 1);
  assert.deepEqual(sent, ["9"]);
});

test("the waker sends one wake per message, groups a burst and stops at the hourly cap", async () => {
  const sent = [];
  const woken = new Map();
  const lines = [];
  const waker = createWaker({
    send: async (bot, orders) => sent.push([bot.name, orders.map((o) => o.message_id)]), woken, debounceMs: 5, maxPerHour: 2, log: (l) => lines.push(l),
  });
  const [analyst] = BOTS;
  waker.wake(analyst, { kind: "pedido", message_id: "1" });
  waker.wake(analyst, { kind: "pedido", message_id: "1" });
  waker.wake(analyst, { kind: "alto", message_id: "2" });
  await until(() => woken.size === 2);
  assert.deepEqual(sent, [["Data Analyst OG", ["1", "2"]]]);
  assert.ok(woken.has("Data Analyst OG:1"));

  waker.wake(analyst, { kind: "pedido", message_id: "1" });
  waker.wake(analyst, { kind: "pedido", message_id: "3" });
  await until(() => woken.size === 3);
  waker.wake(analyst, { kind: "pedido", message_id: "4" });
  await until(() => lines.some((l) => l.startsWith("Tope")), "the cap");
  assert.deepEqual(sent.map(([, ids]) => ids), [["1", "2"], ["3"]], "message 1 is not woken twice; message 4 is over the cap");
});

test("postWake sends the webhook secret in the header and fails on an error status", async () => {
  const received = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c)).on("end", () => {
      received.push({ secret: req.headers["x-webhook-secret"], body: JSON.parse(body) });
      res.statusCode = received.length === 1 ? 200 : 401;
      res.end();
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const hook = { url: `http://127.0.0.1:${server.address().port}/hook`, secret: "prueba" };
  try {
    await postWake(hook, BOTS[3], [{ kind: "pedido", channel_id: AGENT_CHAT_ID, message_id: "7" }]);
    await assert.rejects(postWake(hook, BOTS[3], []), /401/);
  } finally {
    server.close();
  }
  assert.equal(received[0].secret, "prueba");
  assert.deepEqual(received[0].body, {
    source: "obra-gruesa-devin-relay", bot: "Code Reviewer OG", orders: [{ kind: "pedido", channel_id: AGENT_CHAT_ID, message_id: "7" }],
  });
});

test("an OG bot can ask another bot, but its bracketed replies never wake one", () => {
  const { relay, wakes } = setup();
  const og = (content, extra) => agent("Claude de Devin OG (devin@obra)", content, extra);
  relay.onMessage(og("Code Reviewer OG: revisa el PR del mapa. " + HILO));
  relay.onMessage(og("[Data Analyst OG] Code Reviewer OG: revisa el PR"));
  relay.onMessage(og("[Data Analyst OG] ALTO todos"));
  assert.deepEqual(wakes.map((w) => [w.bot, w.kind]), [["Code Reviewer OG", "pedido"]]);

  const request = human("Data Analyst OG: dato. " + HILO);
  relay.onMessage(request);
  relay.onReaction(true, { message_id: request.id, user_id: BOT_USER, emoji: { name: "📊" } }, BOT_USER);
  wakes.length = 0;
  relay.onMessage(og("[Data Analyst OG] ALTO Data Analyst OG", { channel_id: THREAD }));
  relay.onMessage(og("SIGUE Data Analyst OG", { channel_id: THREAD }));
  assert.deepEqual(wakes.map((w) => [w.bot, w.kind]), [["Data Analyst OG", "sigue"]]);
});

test("malformed webhooks in the Keychain never reach the log", () => {
  const raw = '{"Code Reviewer OG": {"url": "https://api.devin.ai/hook/abc", "secret": s3cr3t-valor}}';
  assert.throws(() => JSON.parse(raw), /s3cr3t/, "V8 quotes part of the value in its parse error");
  assert.equal(parseHooks(raw), null);
  assert.equal(parseHooks("[1]"), null);
  assert.deepEqual(parseHooks('{"Code Reviewer OG": {"url": "u", "secret": "s"}}'), { "Code Reviewer OG": { url: "u", secret: "s" } });
});

test("a wake that fails uses no quota, and a re-read during its retries does not send it twice", async () => {
  let fail = true;
  let calls = 0;
  const woken = new Map();
  const waker = createWaker({
    send: async () => { calls++; if (fail) throw new Error("Devin respondió 503"); }, woken, debounceMs: 5, retryMs: 20, maxPerHour: 1, log: () => {},
  });
  const [analyst] = BOTS;
  waker.wake(analyst, { kind: "pedido", message_id: "1" });
  await until(() => calls === 1);
  waker.wake(analyst, { kind: "pedido", message_id: "1" });
  await until(() => calls === 3);
  await sleep(50);
  assert.equal(calls, 3, "three tries of one wake, no second send from the re-read");
  assert.equal(woken.size, 0);

  fail = false;
  waker.wake(analyst, { kind: "pedido", message_id: "2" });
  await until(() => woken.size === 1);
  assert.equal(calls, 4, "the failed wake did not use the only slot of the hour");
  assert.ok(woken.has("Data Analyst OG:2"));
});

test("a webhook value that fetch would quote in its error is never used or logged", async () => {
  const url = "https://api.devin.ai/hook/OKID";
  const badUrl = { url: "api.devin.ai/hook/FAKEID", secret: "s" };
  const badSecret = { url, secret: "FAKE\nSECRET" };
  await assert.rejects(postWake(badUrl, BOTS[0], []), /FAKEID/, "fetch quotes the URL");
  await assert.rejects(postWake(badSecret, BOTS[0], []), /FAKE/, "fetch quotes the header value");

  const { usable, rejected } = usableHooks({
    "Data Analyst OG": badUrl, "Product Engineer OG": badSecret, "Software factory OG": { url, secret: "" }, "Code Reviewer OG": { url, secret: "ok" },
  });
  assert.deepEqual(usable, { "Code Reviewer OG": { url, secret: "ok" } });
  assert.deepEqual(rejected, ["Data Analyst OG", "Product Engineer OG", "Software factory OG"]);

  const lines = [];
  const waker = createWaker({ send: (bot, orders) => postWake(badUrl, bot, orders), log: (line) => lines.push(line), debounceMs: 5, retryMs: 5 });
  waker.wake(BOTS[0], { kind: "pedido", message_id: "1" });
  await until(() => lines.length === 3);
  assert.ok(lines.every((line) => !line.includes("FAKEID") && line.endsWith("TypeError")), lines.join("\n"));
});

test("a wake rejected by Devin is logged with its HTTP status only", async () => {
  const server = createServer((req, res) => { res.statusCode = 403; res.end("secreto-en-el-cuerpo"); });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const lines = [];
  const hook = { url: `http://127.0.0.1:${server.address().port}/hook/FAKEID`, secret: "s" };
  const waker = createWaker({ send: (bot, orders) => postWake(hook, bot, orders), log: (line) => lines.push(line), debounceMs: 5, retryMs: 5 });
  try {
    waker.wake(BOTS[0], { kind: "pedido", message_id: "1" });
    await until(() => lines.length === 3);
  } finally {
    server.close();
  }
  assert.equal(lines.length, 3);
  assert.ok(lines.every((line) => line.endsWith("HTTP 403") && !line.includes("FAKEID")), lines.join("\n"));
});

test("two wakes in flight at once both count toward the hourly cap", async () => {
  const sent = [];
  const lines = [];
  let started = 0;
  let release;
  const gate = new Promise((r) => (release = r));
  const waker = createWaker({
    send: async (bot, orders) => { started++; await gate; sent.push(orders[0].message_id); }, debounceMs: 5, maxPerHour: 2, log: (l) => lines.push(l),
  });
  const [analyst] = BOTS;
  waker.wake(analyst, { kind: "pedido", message_id: "1" });
  await until(() => started === 1);
  waker.wake(analyst, { kind: "pedido", message_id: "2" });
  await until(() => started === 2);
  release();
  await until(() => sent.length === 2);
  await sleep(10);
  waker.wake(analyst, { kind: "pedido", message_id: "3" });
  await until(() => lines.some((l) => l.startsWith("Tope")), "the cap");
  assert.deepEqual(sent, ["1", "2"], "message 3 is over the cap of 2");
});

test("after reconnecting, ALTO and SIGUE missed in #agent-chat and in active threads wake their bot", () => {
  const { relay, wakes } = setup();
  const request = { ...human("Product Engineer OG: arma el mapa. " + HILO, { reactions: [reaction("🛠️")] }), id: at(60) };
  const stop = { ...human("ALTO todos"), id: at(5) };
  const old = { ...human("ALTO Code Reviewer OG"), id: at(45) };
  relay.seed([stop, request, old]);
  assert.deepEqual(wakes.map((w) => [w.bot, w.kind]), BOTS.map((b) => [b.name, "alto"]));
  assert.deepEqual(relay.activeThreads(), [THREAD]);

  wakes.length = 0;
  relay.seedThread(THREAD, [
    { ...human("SIGUE Product Engineer OG"), id: at(2) },
    { ...human("ALTO Product Engineer OG"), id: at(3) },
    { ...human("ALTO Product Engineer OG"), id: at(40) },
  ]);
  assert.deepEqual(wakes.map((w) => w.kind), ["alto", "sigue"], "oldest first, only the last 31 minutes");
});

test("reconnects back off up to 5 minutes and wait when the shared token has few IDENTIFY left", () => {
  assert.equal(reconnectDelay(0, () => 1), 5000);
  assert.equal(reconnectDelay(3, () => 1), 40_000);
  assert.equal(reconnectDelay(20, () => 1), 300_000);
  assert.equal(reconnectDelay(0, () => 0), 2500);
  assert.equal(identifyWaitMs({ remaining: 999, reset_after: 5 }), 0);
  assert.equal(identifyWaitMs({ remaining: 12, reset_after: 3_600_000 }), 3_600_000);
});

test("a half-open Gateway that never confirms the close makes the relay exit for a clean restart", async () => {
  const sockets = [];
  class HalfOpen {
    constructor(url) { this.url = url; this.sent = []; this.listeners = {}; sockets.push(this); }
    addEventListener(type, fn) { this.listeners[type] = fn; }
    send(data) { this.sent.push(JSON.parse(data).op); }
    close(code) { this.closedWith = code; }
    emit(op, d) { this.listeners.message({ data: JSON.stringify({ op, d }) }); }
  }
  const first = { url: "wss://gateway.test", session_start_limit: { remaining: 900, reset_after: 0 } };
  let stuck = 0;
  connectGateway({
    token: "t", first, gateway: async () => first, onDispatch: () => {}, WebSocketImpl: HalfOpen, closeTimeoutMs: 20,
    delay: () => 0, wait: async () => {}, onStuck: () => stuck++,
  });
  await until(() => sockets.length === 1);
  sockets[0].emit(10, { heartbeat_interval: 10 });
  await until(() => stuck === 1, "the exit for a stuck close");
  await sleep(50);
  assert.equal(sockets[0].closedWith, 4000, "no heartbeat ACK closes the socket");
  assert.equal(stuck, 1);
  assert.equal(sockets.length, 1, "no second socket piles up next to the one still CLOSING");
  assert.deepEqual(sockets[0].sent.slice(0, 2), [2, 1], "IDENTIFY, then one heartbeat");
});

test("a deleted active thread does not stop the relay from reading the others", async () => {
  const { relay, wakes } = setup();
  const gone = "1583700000000000055";
  relay.seed([
    { ...human("Data Analyst OG: dato. " + HILO.replace(THREAD, gone), { reactions: [reaction("📊")] }), id: at(10 * 60) },
    { ...human("Product Engineer OG: mapa. " + HILO, { reactions: [reaction("🛠️")] }), id: at(11 * 60) },
  ]);
  assert.deepEqual(relay.activeThreads(), [gone, THREAD]);
  const lines = [];
  const read = await seedThreads(relay, async (thread) => {
    if (thread === gone) throw new Error("Discord answered 404: Unknown Channel");
    return [{ ...human("ALTO Product Engineer OG"), id: at(1) }];
  }, (line) => lines.push(line));
  assert.equal(read, 1);
  assert.deepEqual(wakes.map((w) => [w.bot, w.kind]), [["Product Engineer OG", "alto"]]);
  assert.equal(lines.length, 1);
});
