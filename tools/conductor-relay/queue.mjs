import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { agentChatThreads, newMessages, scrub } from "../discord-mcp/inbox.mjs";
import { mentionedAgents } from "../discord-mcp/agent-inbox.mjs";
import { AGENT_CHAT_ID, HORIZON_MS, OG_PERSONA, agentNamePattern, allowedAuthor, escape, snowflakeAt, timeOf } from "../devin-relay/rules.mjs";

const DEFAULT_PERSONA = "Daniel";

// install.sh writes config.json next to the installed scripts; a repo checkout has none.
export function localPersona(env = process.env) {
  try {
    return JSON.parse(readFileSync(new URL("./config.json", import.meta.url), "utf8")).persona;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  return env.DISCORD_AGENT_PERSON?.trim() || DEFAULT_PERSONA;
}

export function openQueue(path, start = Date.now()) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS installation (singleton INTEGER PRIMARY KEY, started INTEGER);
    CREATE TABLE IF NOT EXISTS dispatch_activation (singleton INTEGER PRIMARY KEY, started INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, messageId TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, sender TEXT, received INTEGER, payload TEXT
    )`);
  db.prepare("INSERT OR IGNORE INTO installation VALUES (1, ?)").run(start);
  // Upgrades must leave previously collected mentions for manual handling.
  db.prepare("INSERT OR IGNORE INTO dispatch_activation VALUES (1, ?)").run(start);
  return db;
}

function isOrder(text, persona) {
  return new RegExp(`^(?:Mac|Codex|Claude) de ${escape(persona)}\\s*[:,]\\s*(?:toma(?:r)?|delega(?:r)?|crea(?:r)? (?:un )?workspace|encargo|tarea|handoff|implementa|revisa)\\b`, "iu")
    .test(text.trimStart());
}

function dispatchStart(db) {
  return db.prepare("SELECT started FROM dispatch_activation WHERE singleton = 1").get().started;
}

export function nextOrder(db, now = Date.now(), persona = DEFAULT_PERSONA) {
  const ownAgent = new RegExp(`^(?:Claude|Codex) de (?:${escape(persona)}|${escape(OG_PERSONA)})$`, "iu");
  const since = Math.max(dispatchStart(db), now - HORIZON_MS);
  const rows = db.prepare(`SELECT id, sender, payload FROM requests
    WHERE received >= ? AND payload IS NOT NULL ORDER BY received, id`).iterate(since);
  for (const row of rows) {
    if (ownAgent.test(row.sender)) continue;
    const item = JSON.parse(row.payload);
    if (item.link.startsWith("https://discord.com/channels/1583604830772011060/") && isOrder(item.text, persona)) {
      return nextReport(db, row.id);
    }
  }
  return null;
}

const retryAfter = new Map();

async function attachmentText(file) {
  const response = await fetch(file.url, { redirect: "error", signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error("Discord attachment unavailable");
  return response.text();
}

export async function collect(db, state, { persona = DEFAULT_PERSONA, ...roster }, now = Date.now(), read = newMessages, download = attachmentText) {
  const guild = state.guilds.find(g => g.channels.some(c => c.id === AGENT_CHAT_ID));
  if (!guild) throw new Error("Missing agent-chat");
  const team = { ids: new Set(roster.discord_ids.map(String)), pattern: agentNamePattern(roster.nombres) };
  const threads = agentChatThreads(guild).filter(c => c.parent_id === AGENT_CHAT_ID && c.name !== "secrets");
  const { started } = db.prepare("SELECT started FROM installation").get();
  const since = snowflakeAt(Math.max(started, now - HORIZON_MS));
  const activated = dispatchStart(db);
  const seen = db.prepare("SELECT 1 FROM requests WHERE id = ?");
  // A retried attachment may predate accepted requests. Check every possible
  // last message in a 60-second window containing the candidate.
  const exceedsLimit = db.prepare(`WITH ends(t) AS (
      SELECT $sent UNION SELECT received FROM requests WHERE received > $sent AND received < $sent + 60000
    )
    SELECT 1 FROM ends JOIN requests ON received > t - 60000 AND received <= t
    GROUP BY t HAVING count(*) >= 10 OR count(*) FILTER (WHERE sender = $sender) >= 3 LIMIT 1`);
  const insert = db.prepare("INSERT INTO requests VALUES (?, ?, ?, ?)");
  db.prepare("DELETE FROM reports WHERE id < ? AND id NOT IN (SELECT id FROM requests WHERE payload IS NOT NULL)").run(since);
  // The oldest retry can still share a window with acknowledged messages outside the inbox.
  db.prepare("DELETE FROM requests WHERE payload IS NULL AND id < ?").run(snowflakeAt(now - HORIZON_MS - 60_000));
  for (const [id, until] of retryAfter) if (until <= now) retryAfter.delete(id);
  let dropped = 0;
  const candidates = [{ id: AGENT_CHAT_ID }, ...threads].flatMap(channel =>
    read(state, channel, since).filter(m => allowedAuthor(m, team) && !seen.get(m.id))
      .map(m => ({ channel, m })));
  candidates.sort((a, b) => a.m.id.localeCompare(b.m.id));
  for (const { channel, m } of candidates) {
    let content = m.content ?? "";
    const file = m.webhook_id && m.attachments?.findLast(a => a.filename === "message.txt"
      && a.size <= 64 * 1024 && /^https:\/\/cdn\.discordapp\.com\/attachments\//.test(a.url));
    if (file) {
      if (retryAfter.has(m.id)) continue;
      try {
        content = [content, await download(file)].filter(Boolean).join("\n");
      } catch {
        retryAfter.set(m.id, now + 60_000);
        console.error("No se pudo leer message.txt", m.id);
        continue;
      }
    }
    const sent = timeOf(m.id);
    // The team MCP prepends reply_to metadata, even when the body is attached.
    const reply = m.webhook_id && /^-# ↪ <@\d+> https:\/\/discord\.com\/channels\/(\d+)\/(\d+)\/\d+\n/.exec(content);
    const body = reply && reply[1] === guild.id && reply[2] === channel.id ? content.slice(reply[0].length) : content;
    const addressed = sent >= activated && isOrder(body, persona);
    if (addressed) content = body;
    if (!addressed && !mentionedAgents(content, persona, roster.nombres).length) {
      if (file) insert.run(m.id, null, null, null);
      continue;
    }
    const sender = m.webhook_id ? m.author.username.split(" (")[0].split(" ·")[0] : m.author.id;
    const limited = exceedsLimit.get({ sent, sender });
    const payload = limited ? null : JSON.stringify({
      author: scrub(m.author.username),
      link: `https://discord.com/channels/${guild.id}/${channel.id}/${m.id}`,
      text: scrub(content),
    });
    // Keep a tombstone even for rejected messages so replay cannot defeat the limit.
    insert.run(m.id, sender, limited ? null : sent, payload);
    if (limited) dropped++;
  }
  return dropped;
}

export function pending(db) {
  return db.prepare("SELECT id, payload FROM requests WHERE payload IS NOT NULL ORDER BY id LIMIT 10")
    .all().map(row => ({ id: row.id, ...JSON.parse(row.payload) }));
}

// Conductor deduplicates retries by messageId. Keep the same UUID across reader restarts.
export function nextReport(db, id) {
  const row = db.prepare("SELECT id, payload FROM requests WHERE payload IS NOT NULL AND (? IS NULL OR id = ?) ORDER BY id LIMIT 1").get(id ?? null, id ?? null);
  if (!row) return null;
  const item = { id: row.id, ...JSON.parse(row.payload) };
  db.prepare("INSERT OR IGNORE INTO reports VALUES (?, ?)").run(item.id, randomUUID());
  const { messageId } = db.prepare("SELECT messageId FROM reports WHERE id = ?").get(item.id);
  return { messageId, item };
}

export function acknowledge(db, ids) {
  const ack = db.prepare("UPDATE requests SET payload = NULL WHERE id = ?");
  for (const id of ids) ack.run(id);
}
