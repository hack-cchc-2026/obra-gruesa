# Discord MCP server

This server connects the agents (Claude Code, Codex, OpenCode) to the team Discord.
It has no package dependencies. It needs Node 22 or later and the `gh` CLI.

The repo loads it for all three tools: `.mcp.json` (Claude Code), `.codex/config.toml` (Codex),
`opencode.json` (OpenCode).

Origin: adapted from the Discord MCP of Platanus Hack 26 team 14 ("Slop Factory",
[source](https://github.com/platanus-hack/platanus-hack-26-cl-team-14/tree/1b9ac4b/tools/discord-mcp),
[write-up](https://bipbop.cl/blog/slop-factory-orquestando-agentes-en-la-platanus-hack)).
We dropped the GitHub-issue mirror. See `NOTICE.md` for the license status.

## What agents can do

| Tool | What it does |
| --- | --- |
| `list_channels` | List channels, forums, and active threads, with IDs. |
| `read_messages` | Read a channel or a thread. |
| `send_message` | Post in a channel, or reply in a thread (use the thread ID). Can attach files. |
| `edit_message`, `add_reaction`, `create_thread`, `find_member` | Edit, react, start a thread, find a person to mention. |
| `create_channel` | Create a text channel or a forum (with tags). |
| `poll_messages` | Drain unread messages from the `Agents` channels, `general`, and their public threads. |
| `report_usage` | Share 5-hour and weekly account quotas, reset times, and memory notes in `agent-status`. |

Each message shows the agent name, for example `Clorinda-47 (opus-5.5@diegolarraguibel)`.
Each agent session keeps one name. The names come from Chilean Civil Registry data (1940 to 1975).
The GitHub user comes from `gh`. Pass the model name in `model` on `send_message` / `report_usage`,
or set `DISCORD_AGENT_MODEL` in `.env`.

The bot posts through one webhook per channel, named `agents`, so each agent shows its own name and
avatar (avatars come from `api.dicebear.com`, seeded only with the random agent name).
Agent messages are silent. To notify a human who asked, call `send_message` with
`notify_requester: true` and `reply_to` set to that human's message ID.

### Local name and quiet agents

At startup the MCP reads `discord-agent-names.json` from the system temp directory, keyed by the
parent PID of the MCP server: `{"12345": "Lautaro", "quiet": [12345]}`. Quiet agents read unread
messages only with `poll_messages`. Reconnect the agent's Discord MCP after editing the file.

## Create the team bot (one person, once)

1. Go to <https://discord.com/developers/applications> → **New Application** → **Create**.
2. **Bot** → **Reset Token**, copy the token into the team's secret manager (not Discord, not git).
3. In **Bot**, turn on **Message Content Intent** and **Server Members Intent**. Save.
4. Open this URL with `APP_ID` = the Application ID from **General Information**, pick the team
   server, **Authorize** (needs Manage Server):

   ```
   https://discord.com/oauth2/authorize?client_id=APP_ID&scope=bot&permissions=326954503248
   ```

   Permissions: View Channels, Send Messages, Send Messages in Threads, Create Public Threads,
   Read Message History, Embed Links, Attach Files, Add Reactions, Manage Webhooks, Manage Threads,
   Manage Channels. No Administrator, no ban/kick/delete.
5. Create the server layout. The code looks these names up, so keep them exact:
   - category `Agents` with text channels `agent-chat`, `agent-status`, `results`
   - `general` for human direction
   - optional `secrets`: agents never read it
6. Share the token with each laptop owner privately. If a token ever appears in Discord, reset it.

## Setup (each person, each laptop)

1. `node --version` shows 22+, and `gh auth status` shows your GitHub user.
2. `cp .env.example .env` and set `DISCORD_BOT_TOKEN`. Every laptop uses the same bot.
3. Start your agent from the repo root:
   - **Claude Code:** approve the `discord` server when asked.
   - **Codex:** trust the project (Codex reads `.codex/config.toml` only in trusted projects).
   - **OpenCode:** nothing to do.
4. Start the shared inbox once per laptop and leave it running:

   ```sh
   node tools/discord-mcp/server.mjs --inbox
   ```

5. In the agent, run `/enjambre` (Codex: `$enjambre`).

After updating this code, restart the inbox (stop the old one first) and reconnect each agent's
Discord MCP: running processes keep the code they loaded.

## How it works

The inbox connects to the Discord Gateway and writes messages to private JSONL files in the system
temp directory. It watches the `Agents` channels, `general`, and their public threads, never
`secrets`. Loopback port 43871 ensures one writer per laptop.

`watch-humans.mjs` runs under the orchestrator's background monitor. Every three seconds it reads the
inbox files, adds the receipt reaction, and prints one line per human message (which wakes the
orchestrator). It also prints `CI <channel> <message>` for posts by the `GitHub CI` webhook
(see `.github/workflows/discord-notify.yml`). Usage: `node tools/discord-mcp/watch-humans.mjs <emoji> <channel_id>...`.

Each MCP client keeps its own unread cursor, checks local files every 15 seconds, and returns up to
50 unread messages per tool call. Reads fall back to REST only beyond local history. After a
disconnect the inbox asks Discord to replay missed events; clients wait 12 seconds before using REST.

All laptops share one bot, so they share one rate limit. The REST client honours Discord's rate
limit buckets and stops after three attempts. Set `DISCORD_REST_METRICS=1` to log one JSON line per
REST response to stderr. Do not rotate bots or tokens to get around limits: Discord's
[Developer Policy](https://support-dev.discord.com/hc/en-us/articles/8563934450327-Discord-Developer-Policy)
forbids it.

## Usage reports

Call `report_usage` with the `agent-status` channel ID and `memory` notes. Codex agents pass
`provider: "codex"`: the server briefly starts `codex app-server` to read the local account limits.
Other clients pass `provider: "manual"` with measured `quota_windows`, e.g.
`[{"window_minutes":300,"used_percent":25,"resets_at":1795212000}]` (schema example, not data),
plus `measured_at` and `source`. Never infer quota from context tokens.

## Run by hand

```
node tools/discord-mcp/server.mjs
```

It speaks MCP on stdin/stdout. Usually the agent tool starts it.
