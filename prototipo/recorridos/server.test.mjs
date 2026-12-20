import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { chmod, cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

async function isolatedState(t) {
  const dir = await mkdtemp(path.join(tmpdir(), "recorridos-state-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return path.join(dir, "estado.json");
}

test("the server listens on IPv4 loopback by default, not a wildcard address", { timeout: 5000 }, async (t) => {
  const env = { ...process.env, PORT: "0", RECORRIDOS_STATE_FILE: await isolatedState(t) };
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

async function startServer(t, { server = fileURLToPath(new URL("./server.mjs", import.meta.url)), stateFile, pace = "0", onChild = () => {}, nodeArgs = [] } = {}) {
  const env = { ...process.env, PORT: "0", LLM_MODE: "cache", DEMO_PACE_MS: pace, RECORRIDOS_STATE_FILE: stateFile ?? await isolatedState(t) };
  delete env.HOST;
  const child = spawn(process.execPath, [...nodeArgs, server], { env, stdio: ["ignore", "pipe", "inherit"] });
  t.after(() => child.kill());
  onChild(child);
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

test("a fresh WhatsApp report and a real video reach the review, accepted summary and tomorrow", {
  timeout: 30000,
  skip: ["ffmpeg", "ffprobe"].some((cmd) => spawnSync(cmd, ["-version"]).error?.code === "ENOENT"),
}, async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "recorridos-entrada-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const server = path.join(dir, "server.mjs");
  for (const entry of ["server.mjs", "lib", "routes", "data/obra.json", "data/cache", "data/fixtures", "data/recorridos"]) {
    await cp(new URL(entry, import.meta.url), path.join(dir, entry), { recursive: true });
  }
  const video = path.join(dir, "terreno.mp4");
  const encoded = spawnSync("ffmpeg", ["-v", "error", "-loop", "1", "-i",
    path.join(dir, "data/recorridos/r2/frames/t001.jpg"), "-t", "3", "-c:v", "libx264", "-threads", "1", "-pix_fmt", "yuv420p", video]);
  assert.equal(encoded.status, 0, encoded.stderr?.toString());
  const stateFile = await isolatedState(t);
  const base = await startServer(t, { server, stateFile });
  const get = (route) => fetch(base + route).then((res) => res.json());
  const post = (route, body) => fetch(base + route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const events = sseEvents((await fetch(base + "/api/eventos")).body);
  t.after(() => events.close());
  const text = "Faltan 7 placas para el cierre; el trabajo quedó al 37%.";
  assert.equal((await post("/api/fuentes/whatsapp", { texto: " " })).status, 400);
  assert.equal((await post("/api/fuentes/whatsapp", { texto: text, item_id: "P99" })).status, 400);
  assert.equal((await fetch(base + "/api/recorridos?nombre=mal.mp4", { method: "POST", body: "no es video" })).status, 400);
  const wsp = await post("/api/fuentes/whatsapp", { texto: text, actor_id: "A06", item_id: "P07" });
  assert.equal(wsp.status, 200);
  const mensaje = (await wsp.json()).fuentes.find((f) => f.texto === text);
  assert.equal(mensaje.simulado, false);
  const bytes = await readFile(video);
  const upload = await fetch(base + "/api/recorridos?nombre=terreno.mp4", { method: "POST", body: bytes });
  assert.equal(upload.status, 202);
  const { id } = await upload.json();
  assert.match((await events.next("lectura.listo")).aviso, /revisión manual/);
  let risk;
  do risk = (await events.next("manana.listo")).manana.find((card) => card.item_id === "P07" && card.reasons.some((r) => r.refs.includes(mensaje.id)));
  while (!risk);
  assert.equal(risk.status, "en_riesgo");
  assert.ok(risk.follow.some((f) => f.text.includes("liberar el frente")));
  const { fuentes, evidencias } = await get("/api/fuentes");
  assert.equal(evidencias.find((e) => e.fuente_id === mensaje.id).avance_pct, 37);
  const uploaded = fuentes.find((f) => f.id === "video-" + id);
  const media = await fetch(base + uploaded.media);
  assert.equal(media.headers.get("content-type"), "video/mp4");
  assert.equal(media.headers.get("accept-ranges"), "bytes");
  assert.deepEqual(Buffer.from(await media.arrayBuffer()), bytes);
  for (const [range, start, end] of [["bytes=5-10", 5, 10], ["bytes=10-", 10, bytes.length - 1], ["bytes=-8", bytes.length - 8, bytes.length - 1]]) {
    const partial = await fetch(base + uploaded.media, { headers: { range } });
    assert.equal(partial.status, 206);
    assert.equal(partial.headers.get("content-range"), "bytes " + start + "-" + end + "/" + bytes.length);
    assert.deepEqual(Buffer.from(await partial.arrayBuffer()), bytes.subarray(start, end + 1));
  }
  for (const range of ["bytes=20-5", "bytes=-0", "bytes=" + bytes.length + "-"]) {
    const unsatisfiable = await fetch(base + uploaded.media, { headers: { range } });
    assert.equal(unsatisfiable.status, 416);
    assert.equal(unsatisfiable.headers.get("content-range"), "bytes */" + bytes.length);
  }
  assert.equal((await fetch(base + `/api/recorridos/${id}/%2e%2e%2fvideo.mp4`)).status, 404);
  const { revisiones } = await get("/api/revisiones");
  const card = revisiones.find((r) => r.item_id === "P07");
  assert.ok(card.recomendacion.fuente_ids.includes(mensaje.id));
  const { plan_update } = await get("/api/estado");
  const accepted = await post("/api/plan/aceptar", { plan_aceptado: plan_update, decisiones: { [card.id]: "por_revisar" } });
  assert.equal(accepted.status, 200);
  const persisted = JSON.parse(await readFile(stateFile, "utf8"));
  assert.equal(persisted.state.decisiones[card.id], "por_revisar");
  assert.ok(persisted.fuentes.fuentes.some((f) => f.id === uploaded.id));
  assert.ok(persisted.reviews.revisiones.some((r) => r.id === card.id));
  assert.ok(persisted.state.manana.some((r) => r.id === risk.id));
  assert.equal((await post("/api/seguir", { manana_id: risk.id, to_id: risk.follow[0].to_id })).status, 200);
  assert.ok((await get("/api/estado")).seguimiento.some((msg) => msg.manana_id === risk.id));
});

test("the first WhatsApp review snapshot restores its source after a restart", { timeout: 10000 }, async (t) => {
  const stateFile = await isolatedState(t);
  const stopAfterReview = `
    import fs from "node:fs";
    const rename = fs.renameSync;
    fs.renameSync = (from, to) => {
      rename(from, to);
      if (to === process.env.RECORRIDOS_STATE_FILE && JSON.parse(fs.readFileSync(to)).reviews.revisiones.length) process.exit(0);
    };
  `;
  const nodeArgs = ["--import", "data:text/javascript," + encodeURIComponent(stopAfterReview)];
  let exit;
  const base = await startServer(t, { stateFile, nodeArgs, onChild: (child) => { exit = once(child, "exit"); } });
  const texto = "Faltan 7 placas para el cierre; el trabajo quedó al 37%.";
  await assert.rejects(fetch(base + "/api/fuentes/whatsapp", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ texto, actor_id: "A06", item_id: "P07" }),
  }));
  assert.deepEqual(await exit, [0, null]);

  const restarted = await startServer(t, { stateFile });
  const get = (route) => fetch(restarted + route).then((res) => res.json());
  const { revisiones } = await get("/api/revisiones");
  const review = revisiones.find((r) => r.item_id === "P07");
  assert.ok(review, "the WhatsApp review was restored");
  const { fuentes } = await get("/api/fuentes");
  assert.ok(fuentes.some((f) => f.texto === texto && review.recomendacion.fuente_ids.includes(f.id)),
    "the source referenced by the restored review was also restored");
});

test("a different WhatsApp blocker needs its own follow-up and reply", { timeout: 10000 }, async (t) => {
  const base = await startServer(t);
  const post = (route, body) => fetch(base + route, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const events = sseEvents((await fetch(base + "/api/eventos")).body);
  t.after(() => events.close());
  assert.equal((await post("/api/recorridos/ejemplo")).status, 202);
  await events.next("manana.listo");
  async function report(texto) {
    assert.equal((await post("/api/fuentes/whatsapp", { texto, item_id: "P07" })).status, 200);
    const { manana } = await events.next("manana.listo");
    const risk = manana.find((card) => card.item_id === "P07");
    assert.ok(risk.reasons.some((r) => r.type === "bloqueo_informado" && r.text.includes(texto)));
    return { manana_id: risk.id, to_id: risk.follow[0].to_id };
  }
  const { manana } = await fetch(base + "/api/estado").then((r) => r.json());
  const original = manana.find((card) => card.item_id === "P07");
  const answeredOthers = [];
  for (const to_id of ["A05", "A07"]) {
    const request = { manana_id: original.id, to_id };
    const { mensaje } = await (await post("/api/seguir", request)).json();
    const { mensaje: replied } = await (await post(`/api/seguir/${mensaje.id}/respuesta`)).json();
    assert.equal(replied.status, "respondido");
    answeredOthers.push([request, replied]);
  }
  const request = await report("Faltan placas para el cierre.");
  for (const [other, replied] of answeredOthers) {
    assert.deepEqual((await (await post("/api/seguir", other)).json()).mensaje, replied);
  }
  const { mensaje: first } = await (await post("/api/seguir", request)).json();
  const { mensaje: answered } = await (await post(`/api/seguir/${first.id}/respuesta`)).json();
  assert.equal(answered.status, "respondido");
  const changed = await report("La partida está bloqueada por una filtración.");
  assert.deepEqual(changed, request);
  assert.equal((await post("/api/seguir", { ...changed, blocker: first.blocker })).status, 409);
  const { mensaje: second } = await (await post("/api/seguir", changed)).json();
  assert.equal(second.status, "esperando_respuesta");
  assert.equal(second.reply, null);
  assert.notEqual(second.id, first.id);
  assert.deepEqual((await (await post("/api/seguir", changed)).json()).mensaje, second);
});

test("the first snapshot with a planning upload includes its orchestrator delivery", { timeout: 10000 }, async (t) => {
  const stateFile = await isolatedState(t);
  const stopAfterPlanning = `
    import fs from "node:fs";
    const rename = fs.renameSync;
    fs.renameSync = (from, to) => {
      rename(from, to);
      if (to === process.env.RECORRIDOS_STATE_FILE && JSON.parse(fs.readFileSync(to)).fuentes.planificacion) process.exit(0);
    };
  `;
  let exit;
  const base = await startServer(t, {
    stateFile, nodeArgs: ["--import", "data:text/javascript," + encodeURIComponent(stopAfterPlanning)],
    onChild: (child) => { exit = once(child, "exit"); },
  });
  await assert.rejects(fetch(base + "/api/fuentes?tipo=planificacion&nombre=planificacion.csv", {
    method: "POST", body: "partida,meta\nP07,Cerrar tabique",
  }));
  assert.deepEqual(await exit, [0, null]);
  const { fuentes, reviews } = JSON.parse(await readFile(stateFile, "utf8"));
  assert.deepEqual(reviews.planificacion, fuentes.planificacion);
  assert.ok(reviews.observaciones.some((o) => o.fuente_id === fuentes.planificacion.fuente_id));
});

test("clearing sources removes a planning upload still in review", { timeout: 10000 }, async (t) => {
  const stateFile = await isolatedState(t);
  const pauseReview = `
    import { registerHooks } from "node:module";
    registerHooks({ load(url, context, next) {
      const out = next(url, context);
      if (url.endsWith("/lib/llm.mjs")) out.source = String(out.source).replace(
        "if (!cacheKey)", 'if (cacheKey.startsWith("orquestador-")) await new Promise(resolve => setTimeout(resolve, 300)); if (!cacheKey)');
      return out;
    } });
  `;
  const base = await startServer(t, { stateFile, nodeArgs: ["--import", "data:text/javascript," + encodeURIComponent(pauseReview)] });
  const events = sseEvents((await fetch(base + "/api/eventos")).body);
  t.after(() => events.close());
  assert.equal((await fetch(base + "/api/recorridos/ejemplo", { method: "POST" })).status, 202);
  await events.next("manana.listo");
  const pending = fetch(base + "/api/fuentes?tipo=planificacion&nombre=planificacion.csv", { method: "POST", body: "P07,Cerrar tabique" });
  let step;
  do step = await events.next("orquestador.paso");
  while (!step.texto.includes("con lo nuevo de la planificación"));
  assert.equal((await fetch(base + "/api/fuentes", { method: "DELETE" })).status, 200);
  await pending;
  const { fuentes, reviews } = JSON.parse(await readFile(stateFile, "utf8"));
  assert.deepEqual(fuentes.fuentes, []);
  assert.equal(fuentes.planificacion, null);
  assert.equal(reviews.planificacion, null);
  assert.ok(reviews.observaciones.every((o) => o.agente === "video"));
});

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

test("source uploads have a byte limit for both sized and streamed bodies", { timeout: 10000 }, async (t) => {
  const base = await startServer(t);
  const url = base + "/api/fuentes?nombre=IMG_2041.jpg";
  const limit = 5 * 1024 * 1024;
  const sized = await fetch(url, { method: "POST", body: Buffer.alloc(limit + 1) });
  assert.equal(sized.status, 413);
  assert.notEqual(sized.headers.get("connection"), "close");
  assert.match((await sized.json()).mensaje, /5 MB/);
  const streamed = await fetch(url, {
    method: "POST", duplex: "half",
    body: (async function* () { yield Buffer.alloc(limit); yield Buffer.of(1); })(),
  });
  assert.equal(streamed.status, 413);
  const whatsapp = await fetch(base + "/api/fuentes/whatsapp", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ texto: "a".repeat(limit) }),
  });
  assert.equal(whatsapp.status, 413);
  assert.deepEqual((await (await fetch(base + "/api/fuentes")).json()).fuentes, []);
  assert.equal((await fetch(url, { method: "POST", body: Buffer.alloc(limit) })).status, 200);
});

test("estado keeps the accepted plan separate until a reset or a new run", { timeout: 15000 }, async (t) => {
  const base = await startServer(t);
  const state = () => fetch(base + "/api/estado").then((res) => res.json());
  const events = sseEvents((await fetch(base + "/api/eventos")).body);
  t.after(() => events.close());
  assert.equal((await fetch(base + "/api/recorridos/ejemplo", { method: "POST" })).status, 202);
  for (const next of ["recorridos/ejemplo", "reiniciar"]) {
    await events.next("manana.listo");
    const original = (await state()).plan_update;
    const accepted = structuredClone(original);
    Object.assign(accepted.items.find((item) => item.id === "P06"), {
      mark: "cumplido", seen_state: "terminado", seen_progress: 100, report_id: "fuentes-P06",
    });
    const save = await fetch(base + "/api/plan/aceptar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ decisiones: { "fuentes-P06": "aceptado" }, plan_aceptado: accepted }),
    });
    assert.equal(save.status, 200);
    await fetch(base + "/api/fuentes", { method: "DELETE" });
    const saved = await state();
    assert.deepEqual(saved.plan_aceptado, accepted);
    assert.deepEqual(saved.plan_update, original);
    assert.ok((await fetch(base + "/api/" + next, { method: "POST" })).ok);
    const fresh = await state();
    assert.equal(fresh.aceptado, null);
    assert.equal(fresh.plan_aceptado ?? null, null);
  }
});

test("reviews and Mañana actions survive a server restart and reset clears both", { timeout: 15000 }, async (t) => {
  const stateFile = await isolatedState(t);
  let child;
  const start = () => startServer(t, { stateFile, onChild: (process) => { child = process; } });
  let base = await start();
  const restart = async () => {
    const exited = once(child, "exit");
    child.kill();
    await exited;
    base = await start();
  };
  const get = (path) => fetch(base + path).then((response) => response.json());
  const post = (path, body) => fetch(base + path, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  assert.equal((await post("/api/fuentes/ejemplo")).status, 200);
  assert.equal((await post("/api/recorridos/ejemplo")).status, 202);
  let reviews;
  for (let attempt = 0; attempt < 50; attempt++) {
    const current = await get("/api/estado");
    reviews = await get("/api/revisiones");
    if (!current.en_proceso && reviews.revisiones.length && !reviews.pendientes) break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  const { revisiones } = reviews;
  assert.ok(revisiones.length);
  const readDay = await get("/api/estado");
  assert.ok(readDay.plan_update && readDay.manana?.length);
  await restart();
  assert.deepEqual((await get("/api/estado")).plan_update, readDay.plan_update);
  assert.deepEqual((await get("/api/estado")).manana, readDay.manana);
  assert.deepEqual((await get("/api/revisiones")).revisiones, revisiones);
  const { id } = revisiones[0];
  assert.equal((await post("/api/revision/decision", { id, decision: "aceptado" })).status, 200);
  const anotherDay = await startServer(t);
  assert.equal((await fetch(anotherDay + "/api/estado").then((res) => res.json())).decisiones, undefined);
  assert.equal((await fetch(anotherDay + "/api/recorridos/ejemplo", { method: "POST" })).status, 202);
  await restart();
  const draft = await get("/api/estado");
  assert.equal(draft.decisiones[id], "aceptado");
  assert.equal(draft.aceptado, null);
  assert.deepEqual((await get("/api/revisiones")).revisiones, revisiones);
  assert.equal((await post("/api/plan/aceptar", { decisiones: draft.decisiones, plan_aceptado: draft.plan_update })).status, 200);
  const risk = draft.manana.find((entry) => entry.follow.length);
  const request = { manana_id: risk.id, to_id: risk.follow[0].to_id, text: "¿Puedes enviar una foto?" };
  assert.equal((await post("/api/seguir", { ...request, to_id: "desconocido" })).status, 404);
  const { mensaje } = await (await post("/api/seguir", request)).json();
  assert.equal(mensaje.text, request.text);
  assert.equal(mensaje.status, "esperando_respuesta");
  await restart();
  assert.deepEqual((await get("/api/estado")).seguimiento, [mensaje]);
  const { mensaje: answered } = await (await post(`/api/seguir/${mensaje.id}/respuesta`)).json();
  assert.equal(answered.reply.simulated, true);
  assert.equal(answered.status, "respondido");
  await restart();
  const saved = await get("/api/estado");
  assert.deepEqual(saved.seguimiento, [answered]);
  assert.deepEqual(saved.plan_aceptado, draft.plan_update);
  assert.ok((await get("/api/fuentes")).fuentes.some((source) => source.tipo === "whatsapp"));
  const sourceReviews = (await get("/api/revisiones")).revisiones;
  assert.equal((await fetch(base + "/api/fuentes", { method: "DELETE" })).status, 200);
  await restart();
  assert.deepEqual(await get("/api/fuentes"), { fuentes: [], evidencias: [], planificacion: null });
  assert.notDeepEqual((await get("/api/revisiones")).revisiones, sourceReviews);
  assert.deepEqual((await get("/api/estado")).plan_aceptado, saved.plan_aceptado);
  assert.equal((await post("/api/reiniciar")).status, 200);
  await restart();
  assert.deepEqual((await get("/api/estado")).seguimiento, []);
  assert.equal((await get("/api/estado")).aceptado, null);
});

test("the server serves the shared recommendation rules as a browser module", { timeout: 10000 }, async (t) => {
  const base = await startServer(t);
  const res = await fetch(new URL("/recomendar.js", base));
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /^text\/javascript/);
  assert.match(await res.text(), /export function recommend\(/);
});

test("restarting an interrupted recorrido preserves loaded sources", { timeout: 10000 }, async (t) => {
  const stateFile = await isolatedState(t);
  let child;
  const base = await startServer(t, { stateFile, pace: "1000", onChild: (process) => { child = process; } });
  assert.equal((await fetch(base + "/api/fuentes/ejemplo", { method: "POST" })).status, 200);
  const fuentes = await fetch(base + "/api/fuentes").then((res) => res.json());
  assert.ok(fuentes.fuentes.some((f) => f.tipo === "whatsapp"));
  assert.equal((await fetch(base + "/api/recorridos/ejemplo", { method: "POST" })).status, 202);
  const exited = once(child, "exit");
  child.kill();
  await exited;
  const restarted = await startServer(t, { stateFile });
  assert.deepEqual(await fetch(restarted + "/api/fuentes").then((res) => res.json()), fuentes);
});

test("restarting after a partial reading starts without an incomplete recorrido", { timeout: 10000 }, async (t) => {
  const stateFile = await isolatedState(t);
  let child;
  const base = await startServer(t, { stateFile, pace: "200", onChild: (process) => { child = process; } });
  const events = sseEvents((await fetch(base + "/api/eventos")).body);
  assert.equal((await fetch(base + "/api/recorridos/ejemplo", { method: "POST" })).status, 202);
  await events.next("lectura.listo");
  const exited = once(child, "exit");
  await events.close();
  child.kill();
  await exited;
  const restarted = await startServer(t, { stateFile });
  const day = await fetch(restarted + "/api/estado").then((res) => res.json());
  assert.equal(day.en_proceso, false);
  assert.deepEqual(day.recorridos.map((r) => r.id), ["r1"]);
  assert.equal(day.plan_update, undefined);
  assert.equal(day.manana, undefined);
});

test("a failed background save leaves the server available", { timeout: 10000 }, async (t) => {
  const stateFile = await isolatedState(t);
  const base = await startServer(t, { stateFile, pace: "200" });
  const events = sseEvents((await fetch(base + "/api/eventos")).body);
  t.after(() => events.close());
  assert.equal((await fetch(base + "/api/recorridos/ejemplo", { method: "POST" })).status, 202);
  await events.next("lectura.listo");
  await mkdir(`${stateFile}.tmp`);
  await events.next("manana.listo");
  const day = await fetch(base + "/api/estado").then((res) => res.json());
  assert.equal(day.en_proceso, false);
  assert.ok(day.plan_update && day.manana.length);
});

test("the first offered program can be accepted and restored immediately", { timeout: 10000 }, async (t) => {
  const stateFile = await isolatedState(t);
  let child;
  const base = await startServer(t, { stateFile, onChild: (process) => { child = process; } });
  const events = sseEvents((await fetch(base + "/api/eventos")).body);
  const post = (route, body) => fetch(base + route, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  assert.equal((await post("/api/fuentes/ejemplo")).status, 200);
  assert.equal((await post("/api/recorridos/ejemplo")).status, 202);
  const { plan_update } = await events.next("plan.propuesto");
  const snapshot = JSON.parse(await readFile(stateFile, "utf8"));
  assert.deepEqual(snapshot.state.plan_update, plan_update);
  assert.ok(snapshot.reviews.revisiones.some((r) => r.change_id === "C02"));
  assert.ok(snapshot.reviews.revisiones.some((r) => !r.change_id));
  assert.equal((await post("/api/revision/decision", { id: "C02", decision: "aceptado" })).status, 200);
  assert.equal((await post("/api/plan/aceptar", { plan_aceptado: plan_update, decisiones: { C02: "aceptado" } })).status, 200);
  const exited = once(child, "exit");
  await events.close();
  child.kill();
  await exited;
  const restarted = await startServer(t, { stateFile });
  const day = await fetch(restarted + "/api/estado").then((res) => res.json());
  assert.deepEqual(day.decisiones, { C02: "aceptado" });
  assert.deepEqual(day.plan_aceptado, plan_update);
  assert.ok(day.manana.length);
  const { revisiones } = await fetch(restarted + "/api/revisiones").then((res) => res.json());
  assert.deepEqual(revisiones, snapshot.reviews.revisiones);
});

test("starting a replacement recorrido drops the old video and its reviews after restart", { timeout: 10000 }, async (t) => {
  const stateFile = await isolatedState(t);
  let child;
  const base = await startServer(t, { stateFile, onChild: (process) => { child = process; } });
  const events = sseEvents((await fetch(base + "/api/eventos")).body);
  const post = (route) => fetch(base + route, { method: "POST" });
  assert.equal((await post("/api/fuentes/ejemplo")).status, 200);
  let sourceReviews;
  do {
    sourceReviews = await fetch(base + "/api/revisiones").then((res) => res.json());
  } while (sourceReviews.pendientes);
  assert.ok(sourceReviews.revisiones.length > 0);
  assert.equal((await post("/api/recorridos/ejemplo")).status, 202);
  await events.next("manana.listo");
  let reviews;
  do {
    reviews = await fetch(base + "/api/revisiones").then((res) => res.json());
  } while (reviews.pendientes);
  assert.ok(reviews.revisiones.some((r) => r.change_id === "C02"));
  const exited = once(child, "exit");
  await events.close();
  child.kill();
  await exited;
  const replacement = await startServer(t, { stateFile, pace: "1000", onChild: (process) => { child = process; } });
  assert.equal((await fetch(replacement + "/api/recorridos/ejemplo", { method: "POST" })).status, 202);
  assert.equal((await fetch(replacement + "/api/estado").then((res) => res.json())).en_proceso, true);
  const interrupted = once(child, "exit");
  child.kill();
  await interrupted;
  const restarted = await startServer(t, { stateFile });
  const day = await fetch(restarted + "/api/estado").then((res) => res.json());
  const fuentes = await fetch(restarted + "/api/fuentes").then((res) => res.json());
  const { revisiones } = await fetch(restarted + "/api/revisiones").then((res) => res.json());
  assert.equal(day.en_proceso, false);
  assert.deepEqual(day.recorridos.map((r) => r.id), ["r1"]);
  assert.ok(fuentes.fuentes.some((f) => f.tipo === "whatsapp"));
  assert.ok(!fuentes.fuentes.some((f) => f.tipo === "video"));
  assert.ok(!revisiones.some((r) => r.change_id));
  assert.deepEqual(revisiones.map((r) => r.id), sourceReviews.revisiones.map((r) => r.id));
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
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0", RECONSTRUCTIONS_DIR: dir, RECORRIDOS_STATE_FILE: path.join(dir, "estado.json") },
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
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0", RECONSTRUCTIONS_DIR: dir, RECORRIDOS_STATE_FILE: path.join(dir, "estado.json") },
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

test("the example's deliveries reach the orchestrator and its routes answer from the cache", { timeout: 30000 }, async (t) => {
  const base = await startServer(t);
  const get = (p) => fetch(base + p).then((res) => res.json());
  const events = sseEvents((await fetch(base + "/api/eventos")).body);
  t.after(() => events.close());
  assert.equal((await fetch(base + "/api/fuentes/ejemplo", { method: "POST" })).status, 200);
  assert.equal((await fetch(base + "/api/recorridos/ejemplo", { method: "POST" })).status, 202);
  await events.next("revisiones.actualizadas");
  let vigentes;
  do {
    await new Promise((r) => setTimeout(r, 100));
    vigentes = await get("/api/revisiones");
  } while (vigentes.pendientes > 0 || (await get("/api/estado")).en_proceso);

  assert.equal(vigentes.revisiones.length, 11);
  assert.deepEqual([...new Set(vigentes.revisiones.map((r) => r.razonamiento))], ["cache"]);
  for (const r of vigentes.revisiones) {
    assert.ok(r.recomendacion.motivo && r.recomendacion.observacion_ids.length > 0, r.id);
  }

  const { agentes } = await get("/api/agentes");
  const by = Object.fromEntries(agentes.map((a) => [a.tipo, a]));
  assert.equal(by.video.estado, "listo");
  assert.equal(by.whatsapp.estado, "listo");
  assert.ok(by.whatsapp.historial.length > 0 && by.whatsapp.historial.length <= 5);
  const { registro } = await get("/api/agentes/registro");
  assert.ok(registro.some((e) => e.event === "orquestador.paso"));
  assert.ok(registro.some((e) => e.event === "agente.paso" && e.data.tipo === "video"));
  assert.ok((await get("/api/fuentes")).evidencias.length > 0);
});
