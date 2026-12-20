#!/bin/sh
set -eu
DISCORD_BOT_TOKEN="$(/usr/bin/security find-generic-password -s obra-gruesa-discord-bot -w)"
export DISCORD_BOT_TOKEN
exec "$1" "$(dirname "$0")/relay.mjs" run
