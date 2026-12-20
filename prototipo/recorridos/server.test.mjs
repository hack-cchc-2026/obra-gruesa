import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chmod, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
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
  await writeFile(path.join(dir, "r2", "modelo.spz"), "SPZ");
  await writeFile(path.join(dir, "r2", "paradas.json"), "[]");
  await writeFile(path.join(dir, "r2", "private.spz"), "private");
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
    assert.deepEqual(await list("r2"), { files: ["piso-0.glb", "modelo.spz", "paradas.json"] });
    assert.deepEqual(await list("r1"), { files: [] });
    for (const route of ["r1/modelos/piso-0.glb", "r2/modelos/private.glb", "r2/modelos/private.spz"]) {
      assert.equal((await fetch(`${url}/api/recorridos/${route}`)).status, 404);
    }
    const res = await fetch(`${url}/api/recorridos/r2/modelos/piso-0.glb`);
    assert.equal(res.headers.get("content-type"), "model/gltf-binary");
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), sample);
    assert.equal(await fetch(`${url}/api/recorridos/r2/modelos/modelo.spz`).then((res) => res.text()), "SPZ");
    assert.deepEqual(await fetch(`${url}/api/recorridos/r2/modelos/paradas.json`).then((res) => res.json()), []);
    return;
  }
  assert.fail("The server exited before it started listening");
});

test("a model that becomes unreadable leaves the server and schematic fallback available", {
  timeout: 5000, skip: process.getuid?.() === 0,
}, async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "recorridos-modelos-"));
  await mkdir(path.join(dir, "r2"));
  const model = path.join(dir, "r2", "modelo.glb");
  await writeFile(model, "glTF");
  const child = spawn(process.execPath, [fileURLToPath(new URL("./server.mjs", import.meta.url))], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0", RECONSTRUCTIONS_DIR: dir },
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(async () => {
    child.kill();
    await rm(dir, { recursive: true, force: true });
  });
  const lines = createInterface({ input: child.stdout });
  for await (const line of lines) {
    if (!line.startsWith("Recorridos en ")) continue;
    const [, url] = line.match(/^Recorridos en (\S+)/);
    const models = `${url}/api/recorridos/r2/modelos`;
    assert.deepEqual(await fetch(models).then((res) => res.json()), { files: ["modelo.glb"] });
    await chmod(model, 0o000);
    assert.equal((await fetch(`${models}/modelo.glb`)).status, 404);
    assert.deepEqual(await fetch(models).then((res) => res.json()), { files: [] });
    assert.equal((await fetch(url)).status, 200);
    return;
  }
  assert.fail("The server exited before it started listening");
});
