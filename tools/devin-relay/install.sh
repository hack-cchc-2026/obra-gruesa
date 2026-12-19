#!/bin/sh
# Installs the Devin relay as a launchd agent on this Mac: always running, restarted after a crash.
# Run it again after changing relay.mjs or rules.mjs. Remove with: launchctl bootout gui/$(id -u)/cl.obragruesa.devin-relay
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
HOME_DIR="$HOME/Library/Application Support/obra-gruesa-devin-relay"
TEAM="$HOME/Library/Application Support/obra-gruesa-granola/equipo.json"
PLIST="$HOME/Library/LaunchAgents/cl.obragruesa.devin-relay.plist"
command -v node >/dev/null 2>&1 || { echo "Falta \`node\` en el PATH; no se instaló nada (ver README)."; exit 1; }
NODE="$(command -v node)"
[ "$("$NODE" -p 'process.versions.node.split(".")[0]')" -ge 22 ] || { echo "Hace falta node 22 o más nuevo; no se instaló nada."; exit 1; }
security find-generic-password -s obra-gruesa-discord-bot >/dev/null 2>&1 || { echo "Falta el token del bot de Discord en el llavero (ver README)."; exit 1; }
security find-generic-password -s obra-gruesa-devin-webhooks >/dev/null 2>&1 || { echo "Faltan los webhooks de Devin en el llavero: pbpaste | node tools/devin-relay/guardar-webhooks.mjs (ver README)."; exit 1; }
# A value saved through the `security -w` prompt is cut at 128 characters and no longer parses.
security find-generic-password -s obra-gruesa-devin-webhooks -w 2>/dev/null | "$NODE" -e 'JSON.parse(require("fs").readFileSync(0, "utf8"))' 2>/dev/null \
  || { echo "Los webhooks de Devin del llavero no son un JSON válido (¿cortados en 128 caracteres?). Guárdalos con guardar-webhooks.mjs (ver README)."; exit 1; }
"$NODE" -e 'const t = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); if (!t.discord_ids?.length || !t.nombres?.length) process.exit(1)' "$TEAM" 2>/dev/null \
  || echo "Aviso: $TEAM necesita discord_ids y nombres; sin ellos nadie despierta a un bot (ver README)."
mkdir -p "$HOME_DIR/devin-relay" "$HOME_DIR/discord-mcp" "$HOME/Library/LaunchAgents"
cp "$HERE/relay.mjs" "$HERE/rules.mjs" "$HOME_DIR/devin-relay/"
cp "$HERE/../discord-mcp/rest.mjs" "$HOME_DIR/discord-mcp/"
cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>cl.obragruesa.devin-relay</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$HOME_DIR/devin-relay/relay.mjs</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/obra-gruesa-devin-relay.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/obra-gruesa-devin-relay.log</string>
</dict></plist>
PL
launchctl bootout "gui/$(id -u)/cl.obragruesa.devin-relay" 2>/dev/null || true
# bootout returns before launchd has removed the old job; bootstrap fails with error 5 until it has.
tries=1
until launchctl bootstrap "gui/$(id -u)" "$PLIST" 2>/dev/null; do
  tries=$((tries + 1))
  sleep 1
  if [ "$tries" -eq 10 ]; then
    launchctl bootstrap "gui/$(id -u)" "$PLIST" || { echo "launchctl bootstrap falló 10 veces; corre install.sh de nuevo en unos segundos."; exit 1; }
    break
  fi
done
echo "Instalado. Log: ~/Library/Logs/obra-gruesa-devin-relay.log"
