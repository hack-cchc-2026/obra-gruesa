// One receipt owner per computer. The agent's background monitor consumes stdout.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";
import { agentEntry, appendAgentInbox, ownPullRequests } from "./agent-inbox.mjs";
import { agentChatThreads, inboxDirectory, localPage, scrub, snapshot, watched } from "./inbox.mjs";
import { ASK_FOR_TOKEN, discord, savedToken } from "./rest.mjs";

const [emoji, ...channels] = process.argv.slice(2);
if (!emoji || !channels.length || channels.some(c => !/^\d{1,20}(:\d{1,20})?$/.test(c))) {
  throw new Error("Usage: node tools/discord-mcp/watch-humans.mjs EMOJI CHANNEL_ID[:LAST_ID] ...");
}
const token = savedToken();
if (!token) throw new Error(ASK_FOR_TOKEN);
const directory = inboxDirectory(token);
mkdirSync(directory, { recursive: true, mode: 0o700 });
const reaction = encodeURIComponent(emoji);
const now = ((BigInt(Date.now()) - 1420070400000n) << 22n).toString();
const cursors = new Map();
function save(file, value) {
  writeFileSync(file + ".next", value, { mode: 0o600 });
  renameSync(file + ".next", file);
}

// A slow or denied reaction must not hold up the local message reader.
async function deliverReceipts(id, cursor) {
  if (cursor.delivering) return;
  cursor.delivering = true;
  try {
    for (const message of cursor.pending) {
      for (;;) {
        try {
          await discord(`/channels/${id}/messages/${message}/reactions/${reaction}/@me`, { method: "PUT" });
          break;
        } catch (error) {
          console.error(`Receipt failed for ${message}: ${error.message}`);
          if (error.discordCode === 10008) break; // Discord deleted the message.
          await sleep(60000);
        }
      }
      cursor.pending.delete(message);
      save(cursor.file + ".pending", JSON.stringify([...cursor.pending]));
    }
  } finally {
    cursor.delivering = false;
  }
}

// ID of the #agent-chat webhook that GitHub Actions uses (DISCORD_CI_WEBHOOK_ID in .env). Unset: no CI wakes.
const ciWebhook = process.env.DISCORD_CI_WEBHOOK_ID?.trim();

// Agent messages for this laptop: they name one of its agents or give a verdict on a PR it is
// Responsable of. The persona is the one the MCP server signs with.
const run = promisify(execFile);
const repo = fileURLToPath(new URL("../..", import.meta.url));
let persona = process.env.DISCORD_AGENT_PERSON?.trim();
let own = [];
async function refreshOwnPullRequests() {
  try {
    persona ||= (await run("gh", ["api", "user", "--jq", ".login"], { cwd: repo, timeout: 30000 })).stdout.trim();
    const { stdout } = await run("gh", ["pr", "list", "--state", "open", "--limit", "100",
      "--json", "number,headRefName,headRefOid,body"], { cwd: repo, timeout: 30000 });
    own = ownPullRequests(JSON.parse(stdout), persona);
  } catch (error) {
    console.error(`No AGENT lines for verdicts until gh answers: ${error.message}`);
  }
}
await refreshOwnPullRequests();
setInterval(refreshOwnPullRequests, 60000);

function follow(id, initial, discovered = false) {
  const file = join(directory, `watch-${reaction}-${id}.cursor`);
  const after = existsSync(file) ? readFileSync(file, "utf8").trim() : initial;
  if (!existsSync(file)) writeFileSync(file, after, { mode: 0o600 });
  const pending = existsSync(file + ".pending") ? JSON.parse(readFileSync(file + ".pending", "utf8")) : [];
  const cursor = { after, file, pending: new Set(pending), delivering: false, discovered };
  cursors.set(id, cursor);
  void deliverReceipts(id, cursor);
}

for (const spec of channels) {
  const [id, initial = now] = spec.split(":");
  follow(id, initial);
}

for (;;) {
  const state = await snapshot();
  const localChannels = state?.guilds.flatMap(watched) ?? [];
  for (const thread of state?.guilds.flatMap(agentChatThreads) ?? []) {
    if (cursors.has(thread.id)) continue;
    // A thread opened while the watcher runs is read from its start; an older one from startup.
    follow(thread.id, BigInt(thread.id) > BigInt(now) ? thread.id : now, true);
    console.error(`Following thread ${thread.id} of #agent-chat.`);
  }
  await Promise.all([...cursors].map(async ([id, cursor]) => {
    const local = localChannels.find(c => c.id === id);
    if (cursor.discovered && !local) return;
    try {
      let page;
      do {
        page = local && localPage(state, local, { after: cursor.after, limit: 20 });
        page ??= (await discord(`/channels/${id}/messages?after=${cursor.after}&limit=20`)).reverse();
        for (const message of page) {
          if (!message.author.bot && !message.webhook_id) {
            cursor.pending.add(message.id);
            save(cursor.file + ".pending", JSON.stringify([...cursor.pending]));
            console.log(`HUMAN ${id} ${message.id}`);
            void deliverReceipts(id, cursor);
          } else if (ciWebhook && message.webhook_id === ciWebhook) {
            // CI failures posted by .github/workflows/discord-notify.yml wake the orchestrator too.
            // Match the webhook ID, not the name: any agent can choose its display name.
            console.log(`CI ${id} ${message.id}`);
          } else if (message.webhook_id) {
            const entry = agentEntry({ ...message, content: scrub(message.content ?? "") }, id, { persona, own });
            if (entry) {
              appendAgentInbox(entry);
              console.log(`AGENT ${id} ${message.id}`);
            }
          }
          save(cursor.file, message.id);
          cursor.after = message.id;
        }
      } while (page.length === 20);
    } catch (error) {
      console.error(`Channel ${id}: ${error.message}`);
    }
  }));
  await sleep(3000);
}
