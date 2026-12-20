#!/bin/sh
set -eu
umask 077
here="$(cd "$(dirname "$0")" && pwd)"
app="$HOME/Library/Application Support/obra-gruesa-conductor-relay"
label=cl.obragruesa.conductor-relay
plist="$HOME/Library/LaunchAgents/$label.plist"
domain="gui/$(id -u)"
node="$(command -v node)"
persona="${1:-${DISCORD_AGENT_PERSON:-Daniel}}"
"$node" -e 'require("node:sqlite"); const t = require(process.argv[1]); if (!t.discord_ids?.length || !t.nombres?.length) process.exit(1)' "$HOME/Library/Application Support/obra-gruesa-granola/equipo.json"
security find-generic-password -s obra-gruesa-discord-bot >/dev/null 2>&1 || { echo "Falta el bot en el llavero"; exit 1; }
mkdir -p "$app/conductor-relay" "$app/discord-mcp" "$app/devin-relay" "$HOME/Library/LaunchAgents"
launchctl bootout "$domain/$label" 2>/dev/null || true
cp "$here/run.sh" "$here/relay.mjs" "$here/queue.mjs" "$here/dispatch.mjs" "$app/conductor-relay/"
cp "$here/../discord-mcp/inbox.mjs" "$here/../discord-mcp/agent-inbox.mjs" "$app/discord-mcp/"
cp "$here/../devin-relay/rules.mjs" "$app/devin-relay/"
"$node" -e 'require("node:fs").writeFileSync(process.argv[1], JSON.stringify({ persona: process.argv[2].trim() }) + "\n")' "$app/conductor-relay/config.json" "$persona"
echo "Persona del Mac: $persona"
cat > "$plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>Label</key><string>$label</string>
<key>ProgramArguments</key><array><string>/bin/sh</string><string>$app/conductor-relay/run.sh</string><string>$node</string></array>
<key>RunAtLoad</key><true/>
<key>KeepAlive</key><true/>
<key>ThrottleInterval</key><integer>15</integer>
<key>StandardErrorPath</key><string>$HOME/Library/Logs/$label.log</string>
</dict></plist>
PL
plutil -lint "$plist"
retry() {
  for attempt in 1 2 3 4 5; do
    "$@" && return 0
    sleep 1
  done
  return 1
}
retry launchctl bootstrap "$domain" "$plist"
# bootstrap leaves the first spawn pending until the next login; kickstart starts it now.
retry launchctl kickstart "$domain/$label"
