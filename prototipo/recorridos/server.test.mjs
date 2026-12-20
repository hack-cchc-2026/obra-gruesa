import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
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

test("reconstructions are optional and belong to one walkthrough", { timeout: 5000 }, async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "recorridos-modelos-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(path.join(dir, "r2"));
  const sample = Buffer.from("glTF");
  await writeFile(path.join(dir, "r2", "piso-0.glb"), sample);
  await writeFile(path.join(dir, "r2", "private.glb"), sample);
  const child = spawn(process.execPath, [fileURLToPath(new URL("./server.mjs", import.meta.url))], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0", RECONSTRUCTIONS_DIR: dir },
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(() => child.kill());
  const lines = createInterface({ input: child.stdout });
  for await (const line of lines) {
    if (!line.startsWith("Recorridos en ")) continue;
    const [, url] = line.match(/^Recorridos en (\S+)/);
    const list = (id) => fetch(`${url}/api/recorridos/${id}/modelos`).then((res) => res.json());
    assert.deepEqual(await list("r2"), { files: ["piso-0.glb"] });
    assert.deepEqual(await list("r1"), { files: [] });
    for (const route of ["r1/modelos/piso-0.glb", "r2/modelos/private.glb"]) {
      assert.equal((await fetch(`${url}/api/recorridos/${route}`)).status, 404);
    }
    const res = await fetch(`${url}/api/recorridos/r2/modelos/piso-0.glb`);
    assert.equal(res.headers.get("content-type"), "model/gltf-binary");
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), sample);
    return;
  }
  assert.fail("The server exited before it started listening");
});
