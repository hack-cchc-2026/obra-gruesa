#!/usr/bin/env node
// Which plan messages a human teammate approved with ✅.
//
//   node .agents/skills/lessons-to-config/aprobaciones.mjs <thread_id> <message_id>...
//
// Prints JSON: [{message_id, aprobada, editada, por: [author ids]}]. Only reactions from a non-bot
// account whose id is in OG_EQUIPO_DISCORD_IDS (comma-separated) or in the `discord_ids` of
// equipo.json (tools/granola-sync/README.md; GRANOLA_HOME overrides its folder) count.
// Discord does not say when a reaction was added, so a ✅ cannot be proven to postdate an edit:
// an edited message is never approved (`editada: true`); post the changed decision again instead.
// Exits 2 without either list: then nobody's ✅ counts.
import { readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const YES = "✅";

export function teamIds(env = process.env) {
  const ids = new Set((env.OG_EQUIPO_DISCORD_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean));
  const file = join(env.GRANOLA_HOME ?? join(homedir(), "Library/Application Support/obra-gruesa-granola"), "equipo.json");
  try {
    for (const id of JSON.parse(readFileSync(file, "utf8")).discord_ids ?? []) ids.add(String(id));
  } catch (err) {
    if (err.code !== "ENOENT") throw new Error(`${file} could not be read: ${err.message}`);
  }
  return ids;
}

export function approvers(users, team) {
  return users.filter((u) => !u.bot && team.has(u.id)).map((u) => u.id);
}

export function verdict(message, users, team) {
  const por = approvers(users, team);
  const editada = Boolean(message.edited_timestamp);
  return { message_id: message.id, aprobada: por.length > 0 && !editada, editada, por };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [thread, ...messages] = process.argv.slice(2);
  if (!thread || !messages.length) {
    console.error("usage: aprobaciones.mjs <thread_id> <message_id>...");
    process.exit(64);
  }
  const team = teamIds();
  if (!team.size) {
    console.error("No team list: set OG_EQUIPO_DISCORD_IDS or create equipo.json. No ✅ counts until then.");
    process.exit(2);
  }
  const { discord } = await import(new URL("../../../tools/discord-mcp/rest.mjs", import.meta.url));
  const out = [];
  try {
    for (const id of messages) {
      const message = await discord(`/channels/${thread}/messages/${id}`);
      const users = await discord(`/channels/${thread}/messages/${id}/reactions/${encodeURIComponent(YES)}?limit=100`);
      out.push(verdict(message, users, team));
    }
  } catch (err) {
    console.error(`Reactions could not be read: ${err.message}`);
    process.exit(1);
  }
  console.log(JSON.stringify(out, null, 2));
}
