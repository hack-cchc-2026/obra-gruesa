#!/usr/bin/env node
// Wakes the Devin OG bots as soon as an order for them reaches Discord, instead of at their next
// scheduled preflight. Runs all the time under launchd on one Mac (tools/devin-relay/install.sh).
// It listens to the Discord Gateway, applies the rules of docs/agents/devin-bots.md (rules.mjs) and
// POSTs to the webhook trigger of the bot's Devin automation. That automation runs the bot's usual
// preflight, which re-checks everything before Devin starts a session.
//
//   node relay.mjs            run
//   node relay.mjs --dry-run  log what it would wake; never calls Devin
//
// Secrets come from the environment or the macOS Keychain and are never printed:
//   obra-gruesa-discord-bot (DISCORD_BOT_TOKEN), obra-gruesa-devin-webhooks (DEVIN_RELAY_WEBHOOKS):
//   {"Data Analyst OG": {"url": "https://…", "secret": "…"}, …}. A bot without an entry is not woken.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { discord, savedToken } from "../discord-mcp/rest.mjs";
import {
  AGENT_CHAT_ID, BOTS, DONE, HORIZON_MS, agentNamePattern, allowedAuthor, hasOwnReaction, ordersIn,
  requestedBot, sameEmoji, snowflakeAt, threadOf, timeOf,
} from "./rules.mjs";

// The scheduled preflight is the backup and reads 31 minutes back; at start the relay wakes
// unclaimed requests from the same window.
export const LOOKBACK_MS = 31 * 60 * 1000;
const MAX_PAGES = 5; // same per-run cap as the preflight
const MAX_THREADS = 3; // same per-run cap as the preflight
const MAX_WAKES_PER_HOUR = 20; // per bot, below Devin's default automation rate limit of 50 runs per hour
const DEBOUNCE_MS = 2000;
const INTENTS = 1 | 512 | 1024 | 32768; // guilds, guild messages, guild message reactions, message content
const FATAL_CLOSE = new Set([4004, 4010, 4011, 4012, 4013, 4014]);
const LOCK_PORT = 43872;

const log = (...a) => console.log(new Date().toISOString(), ...a);

// Keeps the requests of the last 12 hours and turns each Discord event into wakes.
export function createRelay({ team, wake, now = Date.now }) {
  const requests = new Map(); // request message ID -> { bot, thread, claimed, done }
  let duringSeed = null; // reactions that arrive while the REST read is in flight, replayed after it

  function remember(message) {
    const bot = requestedBot(message.content);
    if (!bot) return;
    requests.set(message.id, {
      bot, thread: threadOf(message.content),
      claimed: hasOwnReaction(message, bot.emoji), done: hasOwnReaction(message, DONE),
    });
    for (const id of requests.keys()) if (timeOf(id) < now() - HORIZON_MS) requests.delete(id);
  }

  function threadBots(channelId) {
    return [...requests].filter(([id, r]) => r.thread === channelId && r.claimed && !r.done && timeOf(id) > now() - HORIZON_MS)
      .map(([, r]) => r.bot.name);
  }

  function onMessage(message) {
    const inAgentChat = message.channel_id === AGENT_CHAT_ID;
    const bots = inAgentChat ? [] : threadBots(message.channel_id);
    if ((!inAgentChat && !bots.length) || !allowedAuthor(message, team)) return [];
    if (inAgentChat) remember(message);
    const orders = ordersIn(message, { inAgentChat, threadBots: bots });
    for (const { bot, kind } of orders) wake(bot, { kind, channel_id: message.channel_id, message_id: message.id });
    return orders;
  }

  // A corrected `Hilo:` link moves the active thread.
  function onEdit(message) {
    const request = requests.get(message.id);
    if (request && typeof message.content === "string") request.thread = threadOf(message.content);
  }

  // Only reactions of the team bot itself (me: true) claim or close a request.
  function onReaction(added, event, botUserId) {
    duringSeed?.push([added, event, botUserId]);
    applyReaction(added, event, botUserId);
  }

  function applyReaction(added, event, botUserId) {
    const request = requests.get(event.message_id);
    if (!request || event.user_id !== botUserId) return;
    if (sameEmoji(event.emoji?.name, request.bot.emoji)) request.claimed = added;
    if (sameEmoji(event.emoji?.name, DONE)) request.done = added;
  }

  function startSeed() {
    duringSeed ??= [];
  }

  const oldestFirst = (messages) => [...messages].sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));

  // Messages of #agent-chat read by REST after (re)connecting, while no event reached the relay.
  // Orders of the last LOOKBACK_MS wake their bot; older requests only mark the active threads.
  function seed(messages) {
    for (const message of oldestFirst(messages)) {
      if (!allowedAuthor(message, team)) continue;
      remember(message);
      if (timeOf(message.id) <= now() - LOOKBACK_MS) continue;
      for (const { bot, kind } of ordersIn(message, { inAgentChat: true })) {
        wake(bot, { kind, channel_id: AGENT_CHAT_ID, message_id: message.id });
      }
    }
    for (const reaction of duringSeed ?? []) applyReaction(...reaction);
    duringSeed = null;
  }

  // Active threads, newest request first, to read for ALTO and SIGUE missed while disconnected.
  function activeThreads() {
    const threads = [...requests].filter(([id, r]) => r.thread && r.claimed && !r.done && timeOf(id) > now() - HORIZON_MS)
      .sort(([a], [b]) => (BigInt(a) < BigInt(b) ? 1 : -1)).map(([, r]) => r.thread);
    return [...new Set(threads)];
  }

  function seedThread(channelId, messages) {
    for (const message of oldestFirst(messages)) {
      if (timeOf(message.id) <= now() - LOOKBACK_MS) continue;
      onMessage({ ...message, channel_id: channelId });
    }
  }

  return { onMessage, onEdit, onReaction, startSeed, seed, seedThread, activeThreads, threadBots };
}

// Groups the orders of each bot for DEBOUNCE_MS, wakes it once per message, and stops at the hourly cap.
// `send` returns false when it did not wake the bot, so a later run can still wake it. Only a wake
// that reached Devin counts toward the cap.
export function createWaker({
  send, now = Date.now, woken = new Map(), save = () => {}, debounceMs = DEBOUNCE_MS, maxPerHour = MAX_WAKES_PER_HOUR, retryMs = 5000,
  log: say = log,
}) {
  const pending = new Map();
  const history = new Map();
  const inFlight = new Set();

  async function deliver(bot, orders) {
    for (let attempt = 1; ; attempt++) {
      try {
        return (await send(bot, orders)) !== false;
      } catch (error) {
        say(`${bot.name}: falló el aviso a Devin (intento ${attempt} de 3): ${failureKind(error)}`);
        if (attempt === 3) return false;
        await sleep(attempt * retryMs);
      }
    }
  }

  async function flush(name) {
    const { bot, orders } = pending.get(name);
    pending.delete(name);
    const recent = (history.get(name) ?? []).filter((t) => t > now() - 3600_000);
    history.set(name, recent);
    if (recent.length >= maxPerHour) {
      const ids = [...orders.values()].map((o) => o.message_id).join(", ");
      say(`Tope: ${name} ya se despertó ${maxPerHour} veces en la última hora. Queda para la revisión de respaldo: ${ids}`);
      return;
    }
    for (const key of orders.keys()) inFlight.add(key);
    try {
      if (!(await deliver(bot, [...orders.values()]))) return;
      history.get(name).push(now());
      for (const key of orders.keys()) woken.set(key, now());
      save(woken);
    } finally {
      for (const key of orders.keys()) inFlight.delete(key);
    }
  }

  function wake(bot, order) {
    const key = `${bot.name}:${order.message_id}`;
    if (woken.has(key) || inFlight.has(key)) return;
    if (!pending.has(bot.name)) {
      pending.set(bot.name, { bot, orders: new Map() });
      setTimeout(() => flush(bot.name).catch((error) => say(`${bot.name}: error inesperado (${failureKind(error)})`)), debounceMs);
    }
    pending.get(bot.name).orders.set(key, order);
  }

  return { wake };
}

// Errors from fetch quote the URL or header value they could not use, so a wake failure is logged by
// its kind or HTTP status only.
export const failureKind = (error) => (error?.status ? `HTTP ${error.status}` : error?.name ?? "Error");

// The parse error of a malformed value quotes part of it, so the caller only learns that it failed.
export function parseHooks(raw) {
  try {
    const hooks = JSON.parse(raw);
    return hooks && typeof hooks === "object" && !Array.isArray(hooks) ? hooks : null;
  } catch {
    return null;
  }
}

// Keeps the webhooks fetch can use; for the others it returns only the bot names.
export function usableHooks(hooks) {
  const usable = {};
  const rejected = [];
  for (const bot of BOTS) {
    const hook = hooks[bot.name];
    const ok = typeof hook?.url === "string" && URL.canParse(hook.url)
      && typeof hook.secret === "string" && hook.secret !== "" && !/[\r\n\0]/.test(hook.secret);
    if (ok) usable[bot.name] = { url: hook.url, secret: hook.secret };
    else rejected.push(bot.name);
  }
  return { usable, rejected };
}

export async function postWake(hook, bot, orders) {
  const response = await fetch(hook.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Webhook-Secret": hook.secret },
    body: JSON.stringify({ source: "obra-gruesa-devin-relay", bot: bot.name, orders }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw Object.assign(new Error(`Devin respondió ${response.status}`), { status: response.status });
}

const ITEM_NOT_FOUND = 44; // exit status of `security` when the Keychain has no such item
const SECURITY_TIMEOUT_MS = 10_000;

// Reads the newest active threads, at most MAX_THREADS; a thread that fails (deleted, no access)
// does not stop the others. Returns how many it read.
export async function seedThreads(relay, readThread, say = log) {
  const threads = relay.activeThreads();
  let read = 0;
  for (const thread of threads.slice(0, MAX_THREADS)) {
    try {
      relay.seedThread(thread, await readThread(thread));
      read++;
    } catch (error) {
      say(`No pude leer el hilo activo ${thread} (${error.message}); sigo con los demás.`);
    }
  }
  if (threads.length > MAX_THREADS) say(`Tope: leí ${MAX_THREADS} de ${threads.length} hilos activos al reconectar.`);
  return read;
}

function secret(service, envName) {
  if (process.env[envName]) return process.env[envName];
  try {
    return execFileSync("security", ["find-generic-password", "-s", service, "-w"], {
      encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: SECURITY_TIMEOUT_MS,
    }).trim();
  } catch (error) {
    if (error.status === ITEM_NOT_FOUND) return undefined;
    if (error.code === "ETIMEDOUT") throw new Error(`El llavero no respondió en ${SECURITY_TIMEOUT_MS / 1000} s al leer "${service}"; puede estar bloqueado.`);
    throw new Error(`No pude leer "${service}" del llavero (security salió con ${error.status ?? error.code}); puede estar bloqueado.`);
  }
}

function readJson(file) {
  try {
    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  } catch {
    return null;
  }
}

async function readAgentChat(token, now) {
  const messages = [];
  let before;
  for (let page = 0; page < MAX_PAGES; page++) {
    const batch = await discord(`/channels/${AGENT_CHAT_ID}/messages?limit=100${before ? `&before=${before}` : ""}`, { token });
    messages.push(...batch);
    if (batch.length < 100 || timeOf(batch.at(-1).id) < now - HORIZON_MS) return messages;
    before = batch.at(-1).id;
  }
  log(`Tope: leí ${MAX_PAGES} páginas de #agent-chat sin llegar a 12 h atrás; los pedidos más viejos no cuentan como activos.`);
  return messages;
}

// Reconnects wait 5 s, then double up to 5 min; READY or RESUMED resets the count.
export function reconnectDelay(failures, random = Math.random) {
  return Math.min(5000 * 2 ** failures, 300_000) * (0.5 + random() / 2);
}

// The token is shared with every laptop's inbox, and Discord allows it 1000 IDENTIFY a day
// (session_start_limit). Below the reserve the relay waits for the reset instead of spending them.
const IDENTIFY_RESERVE = 100;
export const identifyWaitMs = (limit) => (limit && limit.remaining < IDENTIFY_RESERVE ? limit.reset_after : 0);

const isRejectedToken = (error) => error.message.startsWith("Discord rejected the token");

export function connectGateway({
  token, first, gateway, onDispatch, WebSocketImpl = WebSocket, closeTimeoutMs = 10_000, delay = reconnectDelay, wait = sleep,
  onStuck = () => process.exit(1),
}) {
  let sessionId, resumeUrl, sequence = null;
  let url = first.url;
  let failures = 0;

  async function readyToIdentify(info) {
    for (;;) {
      if (info) {
        url = info.url;
        const ms = identifyWaitMs(info.session_start_limit);
        if (!ms) return;
        log(`Quedan ${info.session_start_limit.remaining} inicios de sesión de hoy para el bot compartido; espero ${Math.ceil(ms / 60_000)} min antes de conectar.`);
        await wait(ms);
      }
      try {
        info = await gateway();
      } catch (error) {
        if (isRejectedToken(error)) { log("Discord rechazó el token del bot; arréglalo y corre install.sh de nuevo (README)."); process.exit(0); }
        log(`No pude pedir el Gateway a Discord (${failureKind(error)}); reintento en 60 s.`);
        info = null;
        await wait(60_000);
      }
    }
  }

  async function reconnect() {
    await wait(delay(failures++));
    if (!sessionId) await readyToIdentify(null);
    connect();
  }

  function connect() {
    const socket = new WebSocketImpl(`${resumeUrl ?? url}/?v=10&encoding=json`);
    let timer, forced, closed = false, acknowledged = true;
    const send = (op, d) => socket.send(JSON.stringify({ op, d }));
    // On a half-open connection Node's WebSocket stays CLOSING forever and has no way to drop the
    // transport, so the relay exits and launchd starts a clean one 30 s later.
    const restart = (code) => {
      if (forced || closed) return;
      socket.close(code);
      forced = setTimeout(() => {
        closed = true;
        clearTimeout(timer);
        log("El Gateway no confirmó el cierre en 10 s; salgo para que launchd abra una conexión limpia.");
        onStuck();
      }, closeTimeoutMs);
    };
    const beat = () => {
      if (!acknowledged) return restart(4000);
      acknowledged = false;
      send(1, sequence);
    };
    function finish(code) {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      clearTimeout(forced);
      log(`Gateway cerrado (${code}).`);
      // Exit 0: launchd restarts the relay only after a crash, not after Discord refused the token or intents.
      if (FATAL_CLOSE.has(code)) { log("Discord rechazó la conexión; revisa el token y los intents del bot (README)."); process.exit(0); }
      if ([4007, 4009].includes(code)) { sessionId = undefined; resumeUrl = undefined; sequence = null; }
      void reconnect();
    }
    socket.addEventListener("message", ({ data }) => {
      if (closed) return;
      const { op, s, t, d } = JSON.parse(data);
      if (s != null) sequence = s;
      if (op === 10) {
        timer = setTimeout(() => { beat(); timer = setInterval(beat, d.heartbeat_interval); }, Math.random() * d.heartbeat_interval);
        if (sessionId) send(6, { token, session_id: sessionId, seq: sequence });
        else send(2, { token, intents: INTENTS, properties: { os: process.platform, browser: "devin-relay", device: "devin-relay" } });
      }
      if (op === 11) acknowledged = true;
      if (op === 1) send(1, sequence);
      if (op === 9 && !d) { sessionId = undefined; resumeUrl = undefined; sequence = null; }
      if (op === 7 || op === 9) restart(4000);
      if (op === 0) {
        if (t === "READY") { sessionId = d.session_id; resumeUrl = d.resume_gateway_url; }
        if (t === "READY" || t === "RESUMED") failures = 0;
        try {
          onDispatch(t, d);
        } catch (error) {
          log(`Error con el evento ${t}: ${error.stack ?? error.message}`);
        }
      }
    });
    socket.addEventListener("error", () => log("Error en la conexión al Gateway de Discord."));
    socket.addEventListener("close", ({ code }) => finish(code));
  }

  readyToIdentify(first).then(connect);
}

function loadTeam(file) {
  const data = readJson(file);
  if (!data) return null;
  const ids = new Set(Array.isArray(data.discord_ids) ? data.discord_ids.map(String) : []);
  const names = Array.isArray(data.nombres) ? data.nombres.map(String).filter(Boolean) : [];
  return { ids, names, pattern: agentNamePattern(names) };
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const home = process.env.DEVIN_RELAY_HOME ?? join(homedir(), "Library/Application Support/obra-gruesa-devin-relay");
  const teamFile = process.env.DEVIN_RELAY_EQUIPO ?? join(homedir(), "Library/Application Support/obra-gruesa-granola/equipo.json");
  const statePath = join(home, "state.json");
  mkdirSync(home, { recursive: true });

  const lock = createServer((socket) => socket.destroy());
  await new Promise((resolve, reject) => lock.once("error", reject).listen(LOCK_PORT, "127.0.0.1", resolve))
    .catch((error) => {
      if (error.code !== "EADDRINUSE") { log(`No pude abrir el puerto local ${LOCK_PORT} (${error.code}).`); process.exit(1); }
      log(`No arranco: ya hay un relay corriendo en este Mac (puerto ${LOCK_PORT} ocupado). Para probar con --dry-run, detén antes el instalado (README).`);
      process.exit(0);
    });

  // A locked Keychain (right after login) exits 1, so launchd tries again in 30 s.
  let token, raw;
  try {
    token = secret("obra-gruesa-discord-bot", "DISCORD_BOT_TOKEN") ?? savedToken();
    if (!dryRun) raw = secret("obra-gruesa-devin-webhooks", "DEVIN_RELAY_WEBHOOKS");
  } catch (error) {
    log(error.message);
    process.exit(1);
  }
  if (!token) { log("Falta el token del bot de Discord (llavero obra-gruesa-discord-bot o DISCORD_BOT_TOKEN)."); process.exit(0); }

  const team = loadTeam(teamFile);
  if (!team) { log(`${teamFile} no es un JSON válido; corrígelo (README).`); process.exit(0); }
  if (!team.ids.size) log(`Aviso: ${teamFile} no tiene discord_ids; ningún humano puede despertar a un bot.`);
  if (!team.names.length) log(`Aviso: ${teamFile} no tiene nombres; ningún agente puede despertar a un bot.`);

  let hooks = {};
  if (!dryRun) {
    if (!raw) { log("Faltan los webhooks de Devin (llavero obra-gruesa-devin-webhooks); ver README."); process.exit(0); }
    const parsed = parseHooks(raw);
    if (!parsed) { log("Los webhooks de Devin del llavero no son un JSON válido; corrígelos (README)."); process.exit(0); }
    const { usable, rejected } = usableHooks(parsed);
    hooks = usable;
    for (const name of rejected) log(`Aviso: ${name} no tiene un webhook válido (URL y secreto); el relay no lo despierta.`);
  }

  const state = readJson(statePath);
  if (!state) log("state.json no es un JSON válido; parto sin el registro de avisos.");
  const woken = new Map(Object.entries(state?.woken ?? {}));
  const save = (map) => {
    for (const [key, at] of map) if (at < Date.now() - HORIZON_MS - 3600_000) map.delete(key);
    writeFileSync(`${statePath}.next`, JSON.stringify({ woken: Object.fromEntries(map) }), { mode: 0o600 });
    renameSync(`${statePath}.next`, statePath);
  };
  const send = async (bot, orders) => {
    const what = orders.map((o) => `${o.kind} ${o.channel_id}/${o.message_id}`).join(", ");
    if (dryRun) return log(`[dry-run] despertaría a ${bot.name}: ${what}`);
    if (!hooks[bot.name]) {
      log(`${bot.name} sin webhook; queda para la revisión de respaldo: ${what}`);
      return false;
    }
    await postWake(hooks[bot.name], bot, orders);
    log(`Desperté a ${bot.name}: ${what}`);
  };
  const waker = createWaker({ send, woken: dryRun ? new Map(woken) : woken, save: dryRun ? () => {} : save });
  const relay = createRelay({ team, wake: waker.wake });

  let botUserId;
  const seed = async () => {
    relay.startSeed();
    try {
      const messages = await readAgentChat(token, Date.now());
      relay.seed(messages);
      const after = snowflakeAt(Date.now() - LOOKBACK_MS);
      const read = await seedThreads(relay, (thread) => discord(`/channels/${thread}/messages?after=${after}&limit=100`, { token }));
      log(`Leí ${messages.length} mensajes de #agent-chat de las últimas 12 h y ${read} hilos activos.`);
    } catch (error) {
      log(`No pude leer #agent-chat (${error.message}); reintento en 60 s.`);
      setTimeout(seed, 60_000);
    }
  };
  const gateway = () => discord("/gateway/bot", { token });
  let first;
  try {
    first = await gateway();
  } catch (error) {
    if (isRejectedToken(error)) {
      log("Discord rechazó el token del bot; arréglalo y corre install.sh de nuevo (README).");
      process.exit(0);
    }
    log(`No pude pedir el Gateway a Discord (${failureKind(error)}); launchd reintenta en 30 s.`);
    process.exit(1);
  }
  connectGateway({ token, first, gateway, onDispatch: (type, d) => {
    if (type === "READY") {
      botUserId = d.user.id;
      log(`Conectado al Gateway${dryRun ? " (dry-run)" : ""}.`);
      void seed();
    }
    if (type === "MESSAGE_CREATE") {
      const orders = relay.onMessage(d);
      if (dryRun) {
        log(`[dry-run] visto ${d.channel_id}/${d.id}: ${orders.length ? orders.map((o) => `${o.kind} ${o.bot.name}`).join(", ") : "nada que despertar"}`);
      }
    }
    if (type === "MESSAGE_UPDATE") relay.onEdit(d);
    if (type === "MESSAGE_REACTION_ADD" || type === "MESSAGE_REACTION_REMOVE") {
      relay.onReaction(type === "MESSAGE_REACTION_ADD", d, botUserId);
      if (dryRun && d.user_id === botUserId) log(`[dry-run] reacción ${type === "MESSAGE_REACTION_ADD" ? "+" : "-"}${d.emoji?.name} del bot en ${d.channel_id}/${d.message_id}`);
    }
  } });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
