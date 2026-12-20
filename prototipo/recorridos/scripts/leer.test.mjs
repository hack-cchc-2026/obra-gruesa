import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("the reading CLI handles claude output", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "leer-cli-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const folder of ["lib", "scripts", "data/recorridos/r1/frames"]) {
    mkdirSync(join(dir, folder), { recursive: true });
  }
  for (const file of ["lib/llm.mjs", "lib/leer.mjs", "scripts/leer.mjs"]) {
    copyFileSync(new URL(`../${file}`, import.meta.url), join(dir, file));
  }
  writeFileSync(join(dir, "data/obra.json"), JSON.stringify({ fronts: [{ id: "F01" }], items: [], constraints: [] }));
  writeFileSync(join(dir, "data/recorridos/r1/meta.json"), JSON.stringify({
    id: "r1", frames: [{ t: 0, file: "t001.jpg" }],
  }));
  writeFileSync(join(dir, "data/recorridos/r1/frames/t001.jpg"), "frame 0");
  writeFileSync(join(dir, "claude"), [
    "#!/bin/sh",
    "/bin/cat >/dev/null",
    'if [ "$1" = "--version" ]; then exit 0; fi',
    'if [ -n "$FAKE_PREFIX" ]; then',
    '  printf "%s\\303" "$FAKE_PREFIX"',
    "  /bin/sleep 0.1",
    '  printf "\\261"',
    "fi",
    'printf "%s" "$FAKE_STDOUT"',
    'printf "%s" "$FAKE_STDERR" >&2',
    'exit "$FAKE_CODE"',
  ].join("\n"), { mode: 0o700 });

  const runReading = (code, stdout, prefix = "") => spawnSync(process.execPath, ["scripts/leer.mjs", "r1"], {
    cwd: dir,
    env: {
      ...process.env, PATH: dir, ANTHROPIC_API_KEY: "", LLM_MODE: "",
      FAKE_PREFIX: prefix, FAKE_STDOUT: stdout, FAKE_STDERR: "synthetic stderr detail", FAKE_CODE: String(code),
    },
    encoding: "utf8",
  });

  for (const [name, code, stdout] of [
    ["nonzero exit with stderr", 17, ""],
    ["plain text on stdout", 0, "synthetic stdout detail"],
    ["error envelope on stdout", 0, '{"is_error":true,"result":"synthetic result detail"}'],
    ["non-JSON model response", 0, '{"result":"synthetic model detail"}'],
    ["malformed JSON model response", 0, '{"result":"{synthetic JSON detail}"}'],
  ]) {
    await t.test(name, () => {
      const run = runReading(code, stdout);
      assert.equal(run.error, undefined);
      assert.equal(run.status, 1);
      assert.equal(run.stdout, "");
      assert.match(run.stderr, new RegExp(`^El CLI claude [^\\n]+ \\(código ${code}\\)\\n$`));
      assert.doesNotMatch(run.stderr, /synthetic/);
    });
  }

  await t.test("preserves UTF-8 split across stdout chunks", () => {
    const reply = JSON.stringify({ structured_output: { observations: [
      { frame_t: 0, kind: "frente", front_id: "F01", state: "terminado", observed: "baño", confidence: 1 },
    ] } });
    const [prefix, suffix] = reply.split("ñ");
    const run = runReading(0, suffix, prefix);
    assert.equal(run.error, undefined);
    assert.equal(run.status, 0, run.stderr);
    const states = JSON.parse(readFileSync(join(dir, "data/lectura/front_states.r1.json"), "utf8"));
    assert.equal(states[0].observed, "baño");
  });
});

test("r2 replays from its cache using saved redacted r1 states without the r1 cache", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "leer-cache-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const path of ["lib", "scripts", "data/obra.json", "data/cache", "data/recorridos"]) {
    cpSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), join(dir, path), { recursive: true });
  }
  for (const args of [["r1"], ["r2", "--anterior", "r1"]]) {
    const run = spawnSync(process.execPath, ["scripts/leer.mjs", ...args], {
      cwd: dir,
      env: { ...process.env, LLM_MODE: "cache" },
      encoding: "utf8",
    });
    assert.equal(run.error, undefined);
    assert.equal(run.status, 0, run.stderr);
    const states = JSON.parse(readFileSync(join(dir, `data/lectura/front_states.${args[0]}.json`), "utf8"));
    const privateOnly = states.filter((s) => s.state !== "no_visto" && s.frame === null);
    assert.ok(privateOnly.length > 0);
    assert.ok(privateOnly.every((s) => s.observed === ""));
    if (args[0] === "r1") {
      const { calls } = JSON.parse(readFileSync(join(dir, "data/lectura/llamadas.r1.json"), "utf8"));
      assert.ok(calls.length > 0);
      for (const { cacheKey } of calls) rmSync(join(dir, "data/cache", `${cacheKey}.json`));
    }
  }
});
