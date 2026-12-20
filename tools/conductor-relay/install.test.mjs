import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import assert from "node:assert/strict";

const install = join(dirname(fileURLToPath(import.meta.url)), "install.sh");

// Runs install.sh against a temporary HOME and fake security, plutil and launchctl.
// LAUNCHCTL_FAIL lists "verb:times": that verb fails its first `times` calls.
function run(fail, persona = "Diego") {
  const home = mkdtempSync(join(tmpdir(), "relay-install-"));
  const bin = join(home, "bin");
  mkdirSync(bin);
  mkdirSync(join(home, "Library/Application Support/obra-gruesa-granola"), { recursive: true });
  writeFileSync(join(home, "Library/Application Support/obra-gruesa-granola/equipo.json"),
    JSON.stringify({ discord_ids: ["1"], nombres: ["Diego"] }));
  const shim = (name, body) => {
    writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`);
    chmodSync(join(bin, name), 0o755);
  };
  shim("security", "exit 0");
  shim("plutil", "exit 0");
  shim("launchctl", `echo "$1" >> "${home}/calls"
n=$(grep -c "^$1$" "${home}/calls")
for rule in $LAUNCHCTL_FAIL; do
  [ "\${rule%%:*}" = "$1" ] && [ "$n" -le "\${rule#*:}" ] && exit 1
done
exit 0`);
  const result = spawnSync("sh", [install, persona], {
    env: { ...process.env, HOME: home, PATH: `${bin}:${process.env.PATH}`, LAUNCHCTL_FAIL: fail },
    encoding: "utf8",
  });
  const calls = readFileSync(join(home, "calls"), "utf8").trim().split("\n");
  const config = JSON.parse(readFileSync(
    join(home, "Library/Application Support/obra-gruesa-conductor-relay/conductor-relay/config.json"), "utf8"));
  rmSync(home, { recursive: true, force: true });
  return { status: result.status, calls, config };
}

test("install registers the reader once and retries only the failed kickstart", () => {
  const { status, calls, config } = run("kickstart:1");
  assert.equal(status, 0);
  assert.deepEqual(calls, ["bootout", "bootstrap", "kickstart", "kickstart"]);
  assert.deepEqual(config, { persona: "Diego" });
});

test("install retries a failed bootstrap and then starts the reader", () => {
  const { status, calls } = run("bootstrap:2");
  assert.equal(status, 0);
  assert.deepEqual(calls, ["bootout", "bootstrap", "bootstrap", "bootstrap", "kickstart"]);
});

test("install fails when the reader never starts", () => {
  const { status, calls } = run("kickstart:9");
  assert.notEqual(status, 0);
  assert.deepEqual(calls.filter(c => c === "bootstrap"), ["bootstrap"]);
  assert.equal(calls.filter(c => c === "kickstart").length, 5);
});
