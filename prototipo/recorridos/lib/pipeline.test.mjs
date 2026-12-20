import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { readWalkthrough } from "./leer.mjs";
import { findCachedWalkthrough, loadModules, runPipeline } from "./pipeline.mjs";

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const readJson = async (f) => JSON.parse(await fs.readFile(path.join(DATA, f), "utf8"));
const exec = promisify(execFile);

test("fast reading batches are paced in order before the plan and tomorrow risks", async () => {
  const r2 = await readJson("recorridos/r2/meta.json");
  const walkthrough = { ...r2, frames: r2.frames.slice(0, 9) };
  const obra = await readJson("obra.json");
  const { modules, sources } = await loadModules({ forceFixtures: true });
  const events = [];
  const run = runPipeline({
    walkthrough, framesDir: path.join(DATA, "recorridos/r2/frames"), obra,
    emit: (event) => events.push(event), paceMs: 30,
    modules: { ...modules, readWalkthrough: (args) => readWalkthrough({ ...args, ask: async () => ({ frames: [], observations: [] }) }) },
    sources,
  });
  await run;
  assert.deepEqual(events.filter((event) => !["recorrido.creado", "frames.extraido"].includes(event)), [
    "lectura.lote", "lectura.lote", "lectura.listo", "comparacion.listo", "plan.propuesto", "manana.listo",
  ]);
});

test("reading events do not publish descriptions of private frames", async () => {
  const r2 = await readJson("recorridos/r2/meta.json");
  const walkthrough = { ...r2, frames: r2.frames.slice(0, 2) };
  const [privateFrame, publicFrame] = walkthrough.frames;
  const { modules, sources } = await loadModules({ forceFixtures: true });
  sources["leer.mjs"] = "real";
  modules.readWalkthrough = (args) => readWalkthrough({
    ...args,
    ask: async () => ({
      frames: [
        { t: privateFrame.t, private: true, seen: "private description" },
        { t: publicFrame.t, private: false, seen: "work in progress" },
      ],
      observations: [],
    }),
  });
  const batches = [];
  await runPipeline({
    walkthrough, framesDir: path.join(DATA, "recorridos/r2/frames"), obra: await readJson("obra.json"),
    emit: (event, data) => { if (event === "lectura.lote") batches.push(data); }, paceMs: 0, modules, sources,
  });
  assert.deepEqual(batches.flatMap((batch) => batch.cuadros), [
    { t: privateFrame.t, private: true },
    { t: publicFrame.t, private: false },
  ]);
});

test("the simulated reader publishes only known public example frames, not unclassified uploads", async () => {
  const r2 = await readJson("recorridos/r2/meta.json");
  const frames = r2.frames.slice(0, 2);
  const framesDir = path.join(DATA, "recorridos/r2/frames");
  const obra = await readJson("obra.json");
  const { modules, sources } = await loadModules({ forceFixtures: true });
  async function classifications(id) {
    const batches = [];
    await runPipeline({
      walkthrough: { ...r2, id, frames }, framesDir, obra, paceMs: 0, modules, sources,
      emit: (event, data) => { if (event === "lectura.lote") batches.push(data); },
    });
    return batches.flatMap((batch) => batch.cuadros);
  }

  assert.deepEqual(await classifications("r2"), [{ t: 2, private: false }]);
  assert.deepEqual(await classifications("sub-test"), []);
});

test("the pipeline emits the SSE events of the spec in order, one frames.extraido per frame", async () => {
  const walkthrough = await readJson("recorridos/r2/meta.json");
  const obra = await readJson("obra.json");
  const { modules, sources } = await loadModules({ forceFixtures: true });
  const events = [];
  await runPipeline({ walkthrough, framesDir: path.join(DATA, "recorridos/r2/frames"), obra, emit: (e, d) => events.push([e, d]), paceMs: 0, modules, sources });

  const names = events.map(([e]) => e).filter((e, i, a) => e !== a[i - 1]);
  assert.deepEqual(names, ["recorrido.creado", "frames.extraido", "lectura.lote", "lectura.listo", "comparacion.listo", "plan.propuesto", "manana.listo"]);
  assert.equal(events.filter(([e]) => e === "frames.extraido").length, walkthrough.frames.length);
  const batches = events.filter(([e]) => e === "lectura.lote").map(([, d]) => d.frames.length);
  assert.ok(batches.every((n) => n <= 8));
  assert.equal(batches.reduce((a, b) => a + b, 0), walkthrough.frames.length);
});

test("comparison, plan and tomorrow events identify fixture output as simulated", async () => {
  const walkthrough = await readJson("recorridos/r2/meta.json");
  const obra = await readJson("obra.json");
  const { modules, sources } = await loadModules({ forceFixtures: true });
  const events = new Map();
  await runPipeline({ walkthrough, framesDir: path.join(DATA, "recorridos/r2/frames"), obra, emit: (e, d) => events.set(e, d), paceMs: 0, modules, sources });

  for (const name of ["comparacion.listo", "plan.propuesto", "manana.listo"]) {
    assert.equal(events.get(name)?.simulado, true, name);
  }
});

test("a missing frame stops the run with an error event instead of a silent gap", async () => {
  const walkthrough = { ...(await readJson("recorridos/r2/meta.json")), frames: [{ t: 0, file: "t999.jpg" }] };
  const { modules, sources } = await loadModules({ forceFixtures: true });
  const events = [];
  await assert.rejects(runPipeline({ walkthrough, framesDir: path.join(DATA, "recorridos/r2/frames"), obra: {}, emit: (e, d) => events.push([e, d]), paceMs: 0, modules, sources }));
  assert.equal(events.at(-1)[0], "error");
});

test("a video is recognized by file bytes rather than by its name", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "recorridos-sha-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const video = path.join(dir, "another-name.mp4");
  const known = { sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad" };

  await fs.writeFile(video, "abc");
  assert.equal(await findCachedWalkthrough(video, [known]), known);
  await fs.writeFile(video, "abd");
  assert.equal(await findCachedWalkthrough(video, [known]), undefined);
});

const skipWithoutFfmpeg = ["ffmpeg", "ffprobe"].some((cmd) => spawnSync(cmd, ["-version"], { stdio: "ignore" }).status !== 0)
  ? "ffmpeg and ffprobe are not installed"
  : false;

for (const matches of [true, false]) {
  test(`upload ${matches ? "uses known frames after cutting the video" : "reads the newly cut frames when the hash is unknown"}`, { skip: skipWithoutFfmpeg }, async (t) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "recorridos-video-"));
    t.after(() => fs.rm(dir, { recursive: true, force: true }));
    const video = path.join(dir, "upload.mp4");
    // A longer audio track makes the container duration overestimate the frame count.
    const audio = matches ? ["-f", "lavfi", "-i", "anullsrc=d=6"] : [];
    await exec("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=black:s=32x32:r=2:d=4", ...audio, "-c:v", "mpeg4", video]);
    const outDir = path.join(dir, "frames");
    const sha256 = createHash("sha256").update(await fs.readFile(video)).digest("hex");
    const framesDir = path.join(DATA, "recorridos/r2/frames");
    const known = { ...(await readJson("recorridos/r2/meta.json")), frames: [{ t: 0, file: "t001.jpg" }] };
    if (matches) known.sha256 = sha256;
    const cachedWalkthrough = await findCachedWalkthrough(video, [known]);
    assert.equal(cachedWalkthrough, matches ? known : undefined);
    const { modules, sources } = await loadModules({ forceFixtures: true });
    const read = modules.readWalkthrough;
    modules.readWalkthrough = async (args) => {
      assert.equal(args.walkthrough.dir, matches ? framesDir : outDir);
      assert.deepEqual(args.walkthrough.frames.map((f) => f.t), matches ? [0] : [0, 2]);
      await fs.access(path.join(args.walkthrough.dir, args.walkthrough.frames[0].file));
      return read(args);
    };
    const events = [];
    await runPipeline({
      walkthrough: { id: "sub-test", frames: [] }, video, outDir, cachedWalkthrough,
      framesDir: matches ? framesDir : undefined, obra: await readJson("obra.json"),
      emit: (e, d) => events.push([e, d]), paceMs: 0, modules, sources,
    });

    const extracted = events.filter(([e]) => e === "frames.extraido").map(([, d]) => d);
    const batches = events.filter(([e]) => e === "lectura.lote").map(([, d]) => d);
    assert.deepEqual(extracted.map((d) => d.t), [0, 2]);
    assert.equal(extracted.at(-1).total, extracted.length);
    assert.deepEqual(batches.map((d) => d.desde_cache), [false]);
    assert.ok(events.findIndex(([e]) => e === "lectura.lote") > events.findLastIndex(([e]) => e === "frames.extraido"));
  });
}

for (const fromCache of [true, false, undefined]) {
  const name = fromCache === undefined ? "no cache signal" : fromCache ? "all cache hits" : "a cache miss";
  test(`a real reader batch with ${name} reports the correct cache status`, async () => {
    const r2 = await readJson("recorridos/r2/meta.json");
    const walkthrough = { ...r2, id: "sub-test", frames: r2.frames.slice(0, 1) };
    const cachedWalkthrough = fromCache === true ? undefined : r2;
    const { modules, sources } = await loadModules({ forceFixtures: true });
    const read = modules.readWalkthrough;
    sources["leer.mjs"] = "real";
    modules.readWalkthrough = async ({ onFrame, ...args }) => {
      return read({
        ...args,
        onFrame: (batch) => onFrame({ ...batch, fromCache: args.walkthrough.id === "r1" ? true : fromCache }),
      });
    };
    const batches = [];
    await runPipeline({
      walkthrough, cachedWalkthrough, framesDir: path.join(DATA, "recorridos/r2/frames"),
      obra: await readJson("obra.json"), paceMs: 0, modules, sources,
      emit: (event, data) => { if (event === "lectura.lote") batches.push(data); },
    });

    assert.ok(batches.length > 0);
    assert.ok(batches.every((batch) => batch.desde_cache === (fromCache === true)));
  });
}
