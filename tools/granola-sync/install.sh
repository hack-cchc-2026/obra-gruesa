#!/bin/sh
# Installs the Granola sync as a launchd agent on this Mac: one pass every 10 minutes, also after login.
# Run it again after changing sync.mjs. Remove with: launchctl bootout gui/$(id -u)/cl.obragruesa.granola-sync
set -eu
HOME_DIR="$HOME/Library/Application Support/obra-gruesa-granola"
PLIST="$HOME/Library/LaunchAgents/cl.obragruesa.granola-sync.plist"
for bin in node gh claude git; do
  command -v "$bin" >/dev/null 2>&1 || { echo "Falta \`$bin\` en el PATH; no se instaló nada (ver README)."; exit 1; }
done
gh auth status >/dev/null 2>&1 || { echo "gh no tiene sesión iniciada (gh auth login); no se instaló nada."; exit 1; }
NODE="$(command -v node)"
GH_DIR="$(dirname "$(command -v gh)")"
CLAUDE_DIR="$(dirname "$(command -v claude)")"
GIT_DIR="$(dirname "$(command -v git)")"
NODE_DIR="$(dirname "$NODE")"
mkdir -p "$HOME_DIR" "$HOME/Library/LaunchAgents"
cp "$(dirname "$0")/sync.mjs" "$(dirname "$0")/clasificar.md" "$HOME_DIR/"
security find-generic-password -s obra-gruesa-granola >/dev/null 2>&1 || { echo "Falta la API key de Granola en el llavero (ver README)."; exit 1; }
security find-generic-password -s obra-gruesa-discord-meetings >/dev/null 2>&1 || { echo "Falta el webhook de Discord en el llavero (ver README)."; exit 1; }
security find-generic-password -s obra-gruesa-discord-bot >/dev/null 2>&1 || { echo "Falta el token del bot de Discord en el llavero (ver README)."; exit 1; }
[ -f "$HOME_DIR/equipo.json" ] || echo "Aviso: falta $HOME_DIR/equipo.json; ninguna reacción va a contar (ver README)."
cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>cl.obragruesa.granola-sync</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$HOME_DIR/sync.mjs</string></array>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>$CLAUDE_DIR:$NODE_DIR:$GH_DIR:$GIT_DIR:/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
  <key>StartInterval</key><integer>600</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/obra-gruesa-granola.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/obra-gruesa-granola.log</string>
</dict></plist>
PL
launchctl bootout "gui/$(id -u)/cl.obragruesa.granola-sync" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Instalado. Log: ~/Library/Logs/obra-gruesa-granola.log"
