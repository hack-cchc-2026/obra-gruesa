import { DatabaseSync } from "node:sqlite";
import { agentChatThreads, newMessages, scrub } from "../discord-mcp/inbox.mjs";
import { mentionedAgents } from "../discord-mcp/agent-inbox.mjs";
import { AGENT_CHAT_ID, HORIZON_MS, agentNamePattern, allowedAuthor, snowflakeAt } from "../devin-relay/rules.mjs";

export function openQueue(path, start = Date.now()) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS installation (singleton INTEGER PRIMARY KEY, started INTEGER);
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, sender TEXT, received INTEGER, payload TEXT
    )`);
  db.prepare("INSERT OR IGNORE INTO installation VALUES (1, ?)").run(start);
  return db;
}

export function collect(db, state, roster, now = Date.now(), read = newMessages) {
  const guild = state.guilds.find(g => g.channels.some(c => c.id === AGENT_CHAT_ID));
  if (!guild) throw new Error("Missing agent-chat");
  const team = { ids: new Set(roster.discord_ids.map(String)), pattern: agentNamePattern(roster.nombres) };
  const threads = agentChatThreads(guild).filter(c => c.parent_id === AGENT_CHAT_ID && c.name !== "secrets");
  const { started } = db.prepare("SELECT started FROM installation").get();
  const since = snowflakeAt(Math.max(started, now - HORIZON_MS));
  const seen = db.prepare("SELECT 1 FROM requests WHERE id = ?");
  const counts = db.prepare(`SELECT count(*) AS total, count(*) FILTER (WHERE sender = ?) AS personal
    FROM requests WHERE received > ?`);
  const insert = db.prepare("INSERT INTO requests VALUES (?, ?, ?, ?)");
  db.prepare("DELETE FROM requests WHERE payload IS NULL AND id < ?").run(since);
  let dropped = 0;
  for (const channel of [{ id: AGENT_CHAT_ID }, ...threads]) {
    for (const m of read(state, channel, since)) {
      if (!allowedAuthor(m, team) || !mentionedAgents(m.content ?? "", "Daniel", roster.nombres).length || seen.get(m.id)) continue;
      const sender = m.webhook_id ? m.author.username.split(" (")[0].split(" ·")[0] : m.author.id;
      const { total, personal } = counts.get(sender, now - 60_000);
      const limited = personal >= 3 || total >= 10;
      const payload = limited ? null : JSON.stringify({
        author: scrub(m.author.username),
        link: `https://discord.com/channels/${guild.id}/${channel.id}/${m.id}`,
        text: scrub(m.content),
      });
      // Keep a tombstone even for rejected messages so replay cannot defeat the limit.
      insert.run(m.id, sender, limited ? null : now, payload);
      if (limited) dropped++;
    }
  }
  return dropped;
}

export function pending(db) {
  return db.prepare("SELECT id, payload FROM requests WHERE payload IS NOT NULL ORDER BY id LIMIT 10")
    .all().map(row => ({ id: row.id, ...JSON.parse(row.payload) }));
}

export function acknowledge(db, ids) {
  const ack = db.prepare("UPDATE requests SET payload = NULL WHERE id = ?");
  for (const id of ids) ack.run(id);
}
