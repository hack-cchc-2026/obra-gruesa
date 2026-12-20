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

async function startServer(t) {
  const env = { ...process.env, PORT: "0", LLM_MODE: "cache", DEMO_PACE_MS: "0" };
  delete env.HOST;
  const child = spawn(process.execPath, [fileURLToPath(new URL("./server.mjs", import.meta.url))], { env, stdio: ["ignore", "pipe", "inherit"] });
  t.after(() => child.kill());
  for await (const line of createInterface({ input: child.stdout })) {
    const m = line.match(/^Recorridos en (\S+)/);
    if (m) return m[1];
  }
  throw new Error("The server exited before it started listening");
}

function sseEvents(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  return {
    close: () => reader.cancel(),
    async next(name) {
      for (;;) {
        const cut = buffer.indexOf("\n\n");
        if (cut >= 0) {
          const block = buffer.slice(0, cut);
          buffer = buffer.slice(cut + 2);
          if (block.match(/^event: (.+)$/m)?.[1] === name) return JSON.parse(block.match(/^data: (.*)$/m)[1]);
          continue;
        }
        const { value, done } = await reader.read();
        if (done) throw new Error(`The stream closed before the ${name} event`);
        buffer += decoder.decode(value, { stream: true });
      }
    },
  };
}

test("the fuentes routes load, add, stream and clear the sources", { timeout: 15000 }, async (t) => {
  const base = await startServer(t);
  const json = async (path, init) => {
    const res = await fetch(base + path, init);
    return { status: res.status, body: await res.json() };
  };

  assert.deepEqual((await json("/api/fuentes")).body, { fuentes: [], evidencias: [], planificacion: null });

  const stream = await fetch(base + "/api/eventos");
  const events = sseEvents(stream.body);
  t.after(() => events.close());
  assert.deepEqual((await events.next("fuentes")).fuentes, []);

  const ejemplo = await json("/api/fuentes/ejemplo", { method: "POST" });
  assert.equal(ejemplo.status, 200);
  assert.ok(ejemplo.body.evidencias.length > 0 && ejemplo.body.planificacion);
  assert.deepEqual(await events.next("fuentes"), ejemplo.body);

  const media = await fetch(base + ejemplo.body.fuentes.find((f) => f.media).media);
  assert.equal(media.headers.get("content-type"), "image/svg+xml");

  const foto = await json("/api/fuentes?nombre=IMG_2041.jpg", { method: "POST", body: new Uint8Array([1, 2, 3]) });
  assert.ok(foto.body.fuentes.some((f) => f.tipo === "foto" && f.archivo === "IMG_2041.jpg"));
  const plano = await json("/api/fuentes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tipo: "plano", nombre: "A-03.pdf" }) });
  assert.ok(plano.body.fuentes.some((f) => f.tipo === "plano" && f.archivo === "A-03.pdf"));
  assert.equal((await json("/api/fuentes?nombre=hoy.mp4", { method: "POST", body: "x" })).status, 400);
  assert.equal((await json("/api/fuentes?nombre=IMG.jpg", { method: "POST" })).status, 400);

  await json("/api/recorridos/ejemplo", { method: "POST" });
  let conVideo;
  do conVideo = await events.next("fuentes");
  while (!conVideo.fuentes.some((f) => f.tipo === "video"));
  assert.deepEqual(conVideo.fuentes.filter((f) => f.tipo === "video").map((f) => [f.id, f.simulado]), [["video-r2", false]]);

  const vacio = await json("/api/fuentes", { method: "DELETE" });
  assert.deepEqual(vacio.body, { fuentes: [], evidencias: [], planificacion: null });
});

test("the server serves the shared recommendation rules as a browser module", { timeout: 10000 }, async (t) => {
  const base = await startServer(t);
  const res = await fetch(new URL("/recomendar.js", base));
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /^text\/javascript/);
  assert.match(await res.text(), /export function recommend\(/);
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
