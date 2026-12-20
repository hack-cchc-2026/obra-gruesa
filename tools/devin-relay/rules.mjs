// Which Discord messages wake which Devin OG bot. Same rules as docs/agents/devin-bots.md.
export const BOTS = [
  { name: "Data Analyst OG", emoji: "📊" },
  { name: "Product Engineer OG", emoji: "🛠️" },
  { name: "Software factory OG", emoji: "🏭" },
  { name: "Code Reviewer OG", emoji: "🔍" },
];
export const DONE = "🏁";
export const AGENT_CHAT_ID = "1583620200819986534";
export const TEAM_WEBHOOK_ID = "1583630136501342408";
export const HORIZON_MS = 12 * 60 * 60 * 1000;
// The four OG bots share one Discord MCP in Devin, so all of them sign with this persona.
export const OG_PERSONA = "Devin OG";

const DISCORD_EPOCH = 1420070400000n;
export const snowflakeAt = (ms) => String((BigInt(ms) - DISCORD_EPOCH) << 22n);
export const timeOf = (id) => Number((BigInt(id) >> 22n) + DISCORD_EPOCH);

export const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The MCP signs "Claude de <persona> (<model>@<github>)"; a local worker adds " · <name>".
export function agentNamePattern(teamNames) {
  const names = [...teamNames, OG_PERSONA].map(escape).join("|");
  return new RegExp(`^(Claude|Codex) de (${names})( · [^()]+)? \\([^()]+@[^()]+\\)$`);
}

// team: { ids: Set of the teammates' Discord user IDs, pattern: agentNamePattern(...) }
export function allowedAuthor(message, team) {
  if (message.webhook_id) return message.webhook_id === TEAM_WEBHOOK_ID && team.pattern.test(message.author?.username ?? "");
  return team.ids.has(message.author?.id);
}

// Discord may send an emoji with or without the variation selector U+FE0F.
const bare = (emoji) => emoji.replace(/\uFE0F/g, "");
export const sameEmoji = (a, b) => bare(a ?? "") === bare(b ?? "");

// A reaction counts only when the team bot itself added it (me: true).
export const hasOwnReaction = (message, emoji) =>
  (message.reactions ?? []).some((r) => r.me && sameEmoji(r.emoji?.name, emoji));

export function threadOf(content) {
  return /Hilo:\s*<?https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/channels\/\d+\/(\d+)/.exec(content ?? "")?.[1] ?? null;
}

export function requestedBot(content) {
  const text = (content ?? "").trimStart();
  return BOTS.find((b) => text.startsWith(b.name)) ?? null;
}

// Orders in a message from an allowed author. `threadBots` lists the bots whose active thread
// this channel is; in #agent-chat pass inAgentChat. Returns [{ bot, kind: "pedido"|"alto"|"sigue" }].
export function ordersIn(message, { inAgentChat = false, threadBots = [] } = {}) {
  const text = (message.content ?? "").trimStart();
  // An OG bot starts every message it posts with "[<bot name>] ", so its own replies never wake a bot.
  if (text.startsWith("[")) return [];
  if (inAgentChat) {
    const bot = requestedBot(text);
    if (bot && !hasOwnReaction(message, bot.emoji)) return [{ bot, kind: "pedido" }];
  }
  const control = /^(ALTO|SIGUE) +(.*)$/s.exec(text);
  if (!control) return [];
  const [, verb, target] = control;
  const targets = verb === "ALTO" && /^todos\b/.test(target) ? BOTS : BOTS.filter((b) => target.startsWith(b.name));
  const reachable = inAgentChat ? targets : targets.filter((b) => threadBots.includes(b.name));
  return reachable.map((bot) => ({ bot, kind: verb.toLowerCase() }));
}
