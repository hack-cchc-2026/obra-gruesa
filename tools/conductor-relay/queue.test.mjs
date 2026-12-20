import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { AGENT_CHAT_ID as root, HORIZON_MS, TEAM_WEBHOOK_ID, snowflakeAt } from "../devin-relay/rules.mjs";
import { acknowledge, collect, nextOrder, nextReport, openQueue, pending } from "./queue.mjs";

const now = Date.UTC(2026, 11, 19);
const roster = { discord_ids: ["1", "2", "3", "4"], nombres: ["Daniel", "Diego"] };
const thread = { id: "5", type: 11, parent_id: root };
const guild = {
  id: "6",
  channels: [{ id: "7", name: "Agents", type: 4 }, { id: root, name: "agent-chat", type: 0, parent_id: "7" }],
  threads: [thread, { ...thread, id: "8", archived: true }, { ...thread, id: "9", type: 12 },
    { ...thread, id: "10", parent_id: "11" }],
};
function message(i, sender = "1", content = "Claude de Daniel") {
  return { id: snowflakeAt(now + i), author: { id: sender, username: "Diego" }, content };
}
function poll(db, channels, time = now + 100) {
  return collect(db, { guilds: [guild] }, roster, time, (_, channel, since) =>
    (channels[channel.id] ?? []).filter(m => BigInt(m.id) > BigInt(since)));
}

test("accept team humans and signed agents only in agent-chat and active public threads", async () => {
  const db = openQueue(":memory:", now);
  const agent = { ...message(2, "99", "Hola Codex de Daniel (astra) y Claude de Daniel · tarea"),
    webhook_id: TEAM_WEBHOOK_ID, author: { username: "Claude de Diego (model@user)" } };
  await poll(db, {
    [root]: [message(-1), message(1), message(3, "99"), message(4, "1", "Codex de Daniela")],
    5: [agent, { ...agent, id: message(5).id, webhook_id: "other" },
      { ...message(6), webhook_id: TEAM_WEBHOOK_ID }],
    8: [message(7)], 9: [message(8)], 10: [message(9)],
  });
  assert.deepEqual(pending(db).map(m => m.id), [message(1).id, agent.id]);
  assert.equal(pending(db)[1].link, "https://discord.com/channels/6/5/" + agent.id);
  assert.equal(pending(db)[1].text, agent.content);
  db.close();
});

test("replay after ack or rate limit cannot requeue a request", async () => {
  const db = openQueue(":memory:", now);
  const rows = Array.from({ length: 12 }, (_, i) => message(i + 1, String(1 + Math.floor(i / 4))));
  rows.push(message(13, "4"), message(14, "4"));
  assert.equal(await poll(db, { [root]: rows }), 4);
  assert.equal(pending(db).length, 10);
  assert.equal(pending(db).at(-1).id, message(13).id);
  acknowledge(db, pending(db).map(m => m.id));
  await poll(db, { [root]: [...rows, message(61_000)] }, now + 62_000);
  assert.deepEqual(pending(db).map(m => m.id), [message(61_000).id]);
  db.close();
});

test("recover across threads in send order and apply caps to Discord time", async () => {
  const db = openQueue(":memory:", now);
  const channels = { [root]: [message(4), message(61_000), message(122_000)], 5: [message(1), message(2), message(3)] };
  assert.equal(await poll(db, channels, now + 180_000), 1);
  assert.deepEqual(pending(db).map(m => m.id), [1, 2, 3, 61_000, 122_000].map(i => message(i).id));
  db.close();
});

test("read long MCP messages only after verifying the sender and only once", async () => {
  const db = openQueue(":memory:", now);
  const agent = { ...message(1, "99", ""), webhook_id: TEAM_WEBHOOK_ID,
    author: { username: "Claude de Diego (model@user)" },
    attachments: [{ filename: "message.txt", size: 2300, url: "https://cdn.discordapp.com/attachments/5/6/message.txt" }] };
  const content = "a".repeat(2200) + " Codex de Daniel";
  let reads = 0;
  for (let i = 0; i < 2; i++) {
    await collect(db, { guilds: [guild] }, roster, now + 100, (_, c) => c.id === root ?
      [agent, { ...agent, id: message(2).id, webhook_id: "other" }] : [], async () => { reads++; return content; });
  }
  assert.equal(reads, 1);
  assert.equal(pending(db)[0].text, content);
  db.close();
});

test("retry the same report after restart until Tilly acknowledges its Discord ID", async t => {
  const dir = mkdtempSync(join(tmpdir(), "tilly-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "queue.sqlite");
  const first = openQueue(path, now);
  await poll(first, { 5: [message(1), message(2)] });
  const report = nextReport(first);
  assert.match(report.messageId, /^[a-f0-9-]{36}$/);
  assert.equal(nextReport(first, message(2).id).item.id, message(2).id);
  first.close();
  const second = openQueue(path);
  assert.deepEqual(nextReport(second), report);
  acknowledge(second, [report.item.id]);
  assert.notEqual(nextReport(second).messageId, report.messageId);
  acknowledge(second, [message(2).id]);
  assert.equal(nextReport(second), null);
  second.close();
});

test("late attachment retries respect the sender limit at Discord send time", async () => {
  const db = openQueue(":memory:", now);
  const rows = [1, 2, 3, 4].map(i => ({ ...message(i), webhook_id: TEAM_WEBHOOK_ID,
    author: { username: "Claude de Diego (model@user)" } }));
  rows[0].content = "";
  rows[0].attachments = [{ filename: "message.txt", size: 2300, url: "https://cdn.discordapp.com/attachments/5/6/message.txt" }];
  const read = (_, c) => c.id === thread.id ? rows : [];
  await collect(db, { guilds: [guild] }, roster, now + 100, read, async () => { throw new Error("503"); });
  assert.equal(await collect(db, { guilds: [guild] }, roster, now + 60100, read, async () => "Codex de Daniel"), 1);
  assert.deepEqual(pending(db).map(m => m.id), rows.slice(1).map(m => m.id));
  db.close();
});

test("acked requests still count for retries at the inbox horizon", async () => {
  const db = openQueue(":memory:", now);
  const rows = [1, 2, 3, 30000].map(i => ({ ...message(i), webhook_id: TEAM_WEBHOOK_ID,
    author: { username: "Claude de Diego (model@user)" } }));
  rows[3].content = "";
  rows[3].attachments = [{ filename: "message.txt", size: 2300, url: "https://cdn.discordapp.com/attachments/5/6/message.txt" }];
  const read = (_, c, since) => c.id === root ? rows.filter(m => BigInt(m.id) > BigInt(since)) : [];
  await collect(db, { guilds: [guild] }, roster, now + 31000, read, async () => { throw new Error("503"); });
  acknowledge(db, pending(db).map(m => m.id));
  assert.equal(await collect(db, { guilds: [guild] }, roster, now + HORIZON_MS + 10000, read, async () => "Codex de Daniel"), 1);
  assert.deepEqual(pending(db), []);
  db.close();
});

test("dispatch explicit team orders across restarts without consuming the manual queue", async t => {
  const dir = mkdtempSync(join(tmpdir(), "dispatch-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "queue.sqlite");
  let db = openQueue(path, now - 1000);
  db.exec("DROP TABLE dispatch_activation");
  db.close();
  db = openQueue(path, now);
  const state = { guilds: [{ ...guild, id: "1583604830772011060" }] };
  const task = "Mac de Daniel: toma esta tarea continuando el pulido UI";
  const agent = { ...message(5, "99", ""), webhook_id: TEAM_WEBHOOK_ID,
    author: { username: "Claude de Diego (model@user)" },
    attachments: [{ filename: "message.txt", size: 100, url: "https://cdn.discordapp.com/attachments/test" }] };
  const rows = [message(-2, "1", "Codex de Daniel: toma anterior"), message(-1, "1", task),
    message(1, "99", task), message(2, "1", "Codex de Daniel · tarea"),
    { ...agent, id: message(3).id, webhook_id: "other" },
    { ...agent, id: message(4).id, author: { username: "Codex de Daniel · UI (model@user)" } },
    agent, message(6, "2", "Claude de Daniel: revisa la vista")];
  const read = (_, channel) => channel.id === thread.id ? rows : [];
  await collect(db, state, roster, now + 100, read, async () => task);
  const report = nextOrder(db, now + 100);
  assert.equal(report.item.id, agent.id);
  assert.equal(report.item.text, task);
  db.close();
  db = openQueue(path, now + 200);
  assert.deepEqual(nextOrder(db, now + 200), report);
  acknowledge(db, [agent.id]);
  assert.equal(nextOrder(db, now + 200).item.id, message(6).id);
  assert.equal(nextOrder(db, now + HORIZON_MS + 7), null);
  acknowledge(db, [message(6).id]);
  assert.equal(nextOrder(db, now + 200), null);
  assert.deepEqual(pending(db).map(m => m.id), [-2, 2, 4].map(i => message(i).id));
  db.close();
});

test("dispatch ignores other guilds", async () => {
  const db = openQueue(":memory:", now);
  await poll(db, { [root]: [message(1, "1", "Mac de Daniel: crea un workspace")] });
  assert.equal(nextOrder(db, now + 100), null);
  db.close();
});

test("dispatch accepts MCP replies inline and in message.txt only for the matching webhook context", async () => {
  const db = openQueue(":memory:", now);
  const id = "1583604830772011060";
  const header = `-# ↪ <@1> https://discord.com/channels/${id}/${thread.id}/123`;
  const task = "Mac de Daniel: toma la tarea";
  const inline = header + "\n" + task;
  const agent = { webhook_id: TEAM_WEBHOOK_ID, author: { username: "Claude de Diego (model@user)" } };
  const rows = [message(1, "2", inline), { ...message(2, "1", inline.replace("/5/", "/8/")), ...agent },
    { ...message(3, "1", inline), ...agent }, { ...message(4, "1", header), ...agent,
      attachments: [{ filename: "message.txt", size: 2100, url: "https://cdn.discordapp.com/attachments/test" }] }];
  await collect(db, { guilds: [{ ...guild, id }] }, roster, now + 100,
    (_, channel) => channel.id === thread.id ? rows : [], async () => task);
  for (const row of rows.slice(2)) {
    const report = nextOrder(db, now + 100);
    assert.equal(report.item.id, row.id);
    assert.equal(report.item.text, task);
    acknowledge(db, [row.id]);
  }
  assert.equal(nextOrder(db, now + 100), null);
  db.close();
});

test("dispatch orders addressed to this Mac's persona and skip its own agents", async () => {
  const guildId = "1583604830772011060";
  const orders = async (persona, rows) => {
    const db = openQueue(":memory:", now);
    await collect(db, { guilds: [{ ...guild, id: guildId }] }, { ...roster, persona }, now + 100,
      (_, channel) => channel.id === thread.id ? rows : []);
    const ids = [];
    for (let report; (report = nextOrder(db, now + 100, persona)); acknowledge(db, [report.item.id])) ids.push(report.item.id);
    db.close();
    return ids;
  };
  const own = (i, name, content) => ({ ...message(i, "99", content), webhook_id: TEAM_WEBHOOK_ID,
    author: { username: `${name} (model@user)` } });
  const rows = [message(1, "1", "Mac de Diego: crea un workspace para el mapa de grúas"),
    message(2, "2", "Claude de Diego, revisa la vista"), message(3, "1", "Mac de Daniel: toma esta tarea"),
    own(4, "Claude de Diego", "Codex de Diego: implementa el filtro"),
    own(5, "Claude de Diego · mapa", "Mac de Diego: toma esta tarea"),
    own(6, "Claude de Daniel", "Mac de Diego: toma esta tarea")];
  assert.deepEqual(await orders("Diego", rows), [1, 2, 6].map(i => message(i).id));
  assert.deepEqual(await orders(undefined, rows), [message(3).id]);
  // A persona typed in another case still skips this Mac's own agents.
  assert.deepEqual(await orders("diego", rows), [1, 2, 6].map(i => message(i).id));
  assert.deepEqual(await orders("Matías", [message(1, "1", "mac de MATÍAS: toma esta tarea"),
    message(2, "1", "Mac de Matías F: toma esta tarea")]), [message(1).id]);
});
