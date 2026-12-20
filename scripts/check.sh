#!/usr/bin/env bash
# The checks a change must pass before its head SHA goes to review. CI runs this same script on
# every PR and on main. It needs Node 22+ and no secrets or network: the product tests read the
# model answers from the cache (LLM_MODE=cache). Runs in about 20 s; keep it under two minutes.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

failed=()
run() {
  local name=$1
  shift
  echo "▶ $name"
  if "$@"; then
    echo "✔ $name"
  else
    echo "✘ $name"
    failed+=("$name")
  fi
}

run "tools y skills" node --test 'tools/**/*.test.{mjs,js,cjs}' '.agents/skills/**/*.test.{mjs,js,cjs}'
run "torre de control (src)" bash -c 'cd src && LLM_MODE=cache node --test "**/*.test.mjs"'
run "rutas citadas en las reglas" node tools/check-rule-paths/check-rule-paths.mjs
# The recorridos prototype lives on its integration branch until it reaches main.
if [ -f prototipo/recorridos/package.json ]; then
  run "prototipo de recorridos" bash -c 'cd prototipo/recorridos && LLM_MODE=cache node --test "**/*.test.mjs"'
fi

echo
if [ ${#failed[@]} -gt 0 ]; then
  echo "Falló: ${failed[*]}"
  exit 1
fi
echo "Todo pasó."
