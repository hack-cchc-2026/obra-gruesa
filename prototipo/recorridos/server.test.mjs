import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("the server listens on IPv4 loopback by default, not a wildcard address", { timeout: 5000 }, async (t) => {
  const env = { ...process.env, PORT: "0" };
  delete env.HOST;
  const child = spawn(process.execPath, [fileURLToPath(new URL("./server.mjs", import.meta.url))], {
    env,
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(() => child.kill());
  const lines = createInterface({ input: child.stdout });
  for await (const line of lines) {
    if (!line.startsWith("Recorridos en ")) continue;
    const [, url] = line.match(/^Recorridos en (\S+)/);
    assert.equal(new URL(url).hostname, "127.0.0.1");
    return;
  }
  assert.fail("The server exited before it started listening");
});
