---
name: verify
description: Check a change by running the torre de control (and the recorridos prototype when the branch has it) the way a person uses it, from a clean snapshot of HEAD, with no screen and only demo data. Use before you post a head SHA for review, after any change under src/ or prototipo/recorridos/, and whenever someone asks to verify, run or try the app.
---

# Verify

Tests say the code does what the tests ask. This skill checks that the app does what a person
needs. Run `bash scripts/check.sh` first; it must pass.

Everything here runs from a clean snapshot of HEAD with Node 22+, without `src/.env`: the server uses the
seeded demo scene and reads model answers from the cache. Never put a real key in the commands or
the output.

## 1. Start the demo in isolation

Run the blocks in one dedicated Bash shell from the repository root. Commit the change you
want to test first. The snapshot excludes local state and untracked files. Each server picks
a free port. Exiting this shell stops its own jobs, including on a failed check.

```bash
set -eo pipefail
mkdir -p .context/tmp
run_dir=$(mktemp -d "$PWD/.context/tmp/verify.XXXXXXXX")
git archive HEAD | tar -x -C "$run_dir"
stop_demo() {
  local pid
  for pid in $(jobs -pr); do kill "$pid" 2>/dev/null || true; done
  wait || true
}
trap stop_demo EXIT
demo_url() {
  local url i
  for i in {1..100}; do
    url=$(grep -Eo 'http://127[.]0[.]0[.]1:[0-9]+' "$1" | head -1 || true)
    if [ -n "$url" ]; then echo "$url"; return; fi
    sleep 0.1
  done
  echo "Startup failed. Check $1" >&2
  return 1
}
export HOST=127.0.0.1 PORT=0 LLM_MODE=cache
export RECORRIDO_URL=http://127.0.0.1:1
if [ -f "$run_dir/prototipo/recorridos/server.mjs" ]; then
  (cd "$run_dir/prototipo/recorridos" && npm ci --omit=dev)
  (cd "$run_dir/prototipo/recorridos" && exec node server.mjs) > "$run_dir/recorridos.log" 2>&1 &
  RECORRIDO_URL=$(demo_url "$run_dir/recorridos.log")
  curl -fsS -o /dev/null "$RECORRIDO_URL/api/estado"
fi
(cd "$run_dir/src" && exec node server/main.mjs --reset) > "$run_dir/torre.log" 2>&1 &
B=$(demo_url "$run_dir/torre.log")
curl -fsS -o /dev/null "$B/manana"
echo "$B"
```

## 2. Go through the part that changed

Hit each page and API route your change touches, and show the status and the relevant output:

```bash
for p in /manana /avisos /wsp /llamada /llamada/qr; do echo "$p $(curl -s -o /dev/null -w '%{http_code}' $B$p)"; done
curl -s $B/api/llamadas/estado
```

Then exercise the changed behavior through its API, the way the page calls it. Read the route in
`src/server/routes/` to find the request the page sends.

## 3. Try something that should fail

Show that the app refuses it, with the status code and the message. Pick what fits the change, for
example:

- A path outside the web folders: `curl -s -o /dev/null -w '%{http_code}' "$B/..%2F..%2F.env"`
  must not be 200.
- A webhook of the call without the token: `curl -s -X POST $B/api/llamadas/telefono/inicio`
  must be 404 without `LLAMADA_WEBHOOK_TOKEN`, or 401 with it.
- A body with a missing or empty field the route requires must give a 4xx with a clear message in
  Spanish, never a 500.

## 4. Show a screen when it changed

A change to something a person sees needs a screenshot of the running app at the size its dueño
uses (`docs/rules/ui.md`): 390×844 for a jefe de obra or capataz on a phone, 1440×900 for the
oficina técnica. With Chrome or Chromium installed:

```bash
chrome --headless=new --hide-scrollbars --window-size=390,844 \
  --screenshot="$run_dir/manana-390.png" "$B/manana"
```

The binary is `google-chrome` or `chromium` on Linux and
`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"` on macOS. Open the image and check
it before you attach it.

## 5. The recorridos prototype, when the branch has it

```bash
if [ -f "$run_dir/prototipo/recorridos/server.mjs" ]; then
  curl -fsS -o /dev/null -w '%{http_code}\n' "$RECORRIDO_URL/"
  curl -fsS "$B/api/recorrido/manana"
fi
```

## 6. Stop and report

Exit the dedicated Bash shell to run the cleanup trap. Keep the logs and screenshots under
`$run_dir` for review.

Report what you ran, the status codes and outputs, and the screenshots, in the PR and the thread.
Say "no verificado" for anything you could not run, and why. If a step here no longer works, fix
this skill in the same PR.
