---
name: verify
description: Check a change by running the torre de control (and the recorridos prototype when the branch has it) the way a person uses it, from a fresh clone, with no screen and only demo data. Use before you post a head SHA for review, after any change under src/ or prototipo/recorridos/, and whenever someone asks to verify, run or try the app.
---

# Verify

Tests say the code does what the tests ask. This skill checks that the app does what a person
needs. Run `bash scripts/check.sh` first; it must pass.

Everything here runs from a fresh clone with Node 22+, without `src/.env`: the server uses the
seeded demo scene and reads model answers from the cache. Never put a real key in the commands or
the output.

## 1. Start the torre de control

```bash
cd src
PORT=4199 node server/main.mjs --reset > /tmp/torre.log 2>&1 &
echo $! > /tmp/torre.pid
for i in $(seq 1 20); do curl -sf -o /dev/null http://127.0.0.1:4199/manana && break; sleep 0.5; done
```

`--reset` loads the demo scene, forces `LLM_MODE=cache` and listens only on `127.0.0.1`. Use a
port other than 4100: another workspace may be using it.

## 2. Go through the part that changed

Hit each page and API route your change touches, and show the status and the relevant output:

```bash
B=http://127.0.0.1:4199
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
  --screenshot=/tmp/manana-390.png http://127.0.0.1:4199/manana
```

The binary is `google-chrome` or `chromium` on Linux and
`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"` on macOS. Open the image and check
it before you attach it.

## 5. The recorridos prototype, when the branch has it

```bash
cd prototipo/recorridos && npm ci --omit=dev
PORT=4320 node server.mjs > /tmp/recorridos.log 2>&1 &
echo $! > /tmp/recorridos.pid
for i in $(seq 1 20); do curl -sf -o /dev/null http://127.0.0.1:4320/api/estado && break; sleep 0.5; done
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4320/
```

With both servers up, `curl -s http://127.0.0.1:4199/api/recorrido/manana` shows the findings the
torre takes from the recorrido (`RECORRIDO_URL` defaults to port 4320).

## 6. Stop and report

Stop only the servers you started, by their PID:

```bash
kill "$(cat /tmp/torre.pid)" "$(cat /tmp/recorridos.pid 2>/dev/null)" 2>/dev/null
```

Never use `pkill -f` or `killall` with the server command: other worktrees on the same machine run
the same command for their demo and would stop too.

Report what you ran, the status codes and outputs, and the screenshots, in the PR and the thread.
Say "no verificado" for anything you could not run, and why. If a step here no longer works, fix
this skill in the same PR.
