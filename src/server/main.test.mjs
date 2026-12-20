import { test } from "node:test";
import assert from "node:assert/strict";
import { get } from "node:http";
import { start } from "./main.mjs";
import { createStore } from "../store/store.mjs";
import { buildSeed } from "../store/seed.mjs";
import { attendanceCrews } from "../llamada/servicio.mjs";

test("the local server accepts only single image names for photos", async (t) => {
  delete process.env.HOST;
  const { server } = await start({ port: 0, store: createStore({ persist: false }) });
  t.after(() => server.close());
  const { address, port } = server.address();
  const status = (file, host = "localhost") => new Promise((resolve, reject) => {
    get({ hostname: "127.0.0.1", port, path: "/media/fotos/" + file, headers: { host } }, (res) => {
      res.resume();
      resolve(res.statusCode);
    }).on("error", reject);
  });
  for (const file of ["..%2F..%2F.env", "..%2F..%2Fpackage.json", "%2e%2e%2ffotos%2ffoto-01.jpg",
    "%2e%2e", "%2Ffoto-01.jpg", "foto-05.jpg"]) {
    assert.equal(await status(file), 404, file);
  }
  assert.equal(address, "127.0.0.1");
  assert.equal(await status("%ZZ"), 400);
  assert.equal(await status("foto-01.jpg", "[invalid"), 400);
  assert.equal(await status("foto-01.jpg"), 200);
});

test("startup replaces the retired attachment without resetting a saved scene", async (t) => {
  const store = createStore({ persist: false });
  store.setMeta({ now: "2026-12-22T10:00:00Z", scene_step: 4 });
  store.insert("messages", { id: "M13", text: "", photo: "foto-05.jpg" });
  store.insert("site_updates", { id: "U-M13", message_id: "M13", raw: { photo: "foto-05.jpg" } });
  const { server } = await start({ port: 0, store });
  t.after(() => server.close());
  const message = store.get("messages", "M13");
  assert.equal(message.photo, null);
  assert.ok(message.text);
  assert.deepEqual(store.get("site_updates", "U-M13").raw, { text: message.text });
  assert.equal(store.meta().scene_step, 4);
});

test("startup adds missing demo attendance rows without resetting saved marks", async (t) => {
  const store = createStore({ persist: false });
  const scene = buildSeed();
  const marked = scene.workers.find((worker) => worker.id === "T12");
  marked.days[scene.meta.date] = "P";
  scene.workers = scene.workers.filter((worker) => !["T13", "T14", "T15", "T16"].includes(worker.id));
  scene.actors = scene.actors.filter((actor) => actor.id !== "A11");
  scene.meta.scene_step = 4;
  store.replace(scene);
  assert.deepEqual(attendanceCrews(store.snapshot()), []);

  const { server } = await start({ port: 0, store });
  t.after(() => server.close());
  assert.deepEqual(attendanceCrews(store.snapshot()).map(({ id, trabajadores }) => [
    id, trabajadores.map((worker) => worker.id),
  ]), [["A06", ["T13"]], ["A11", ["T14", "T15"]]]);
  assert.equal(store.get("workers", "T16").photo_pending_date, scene.meta.date);
  assert.deepEqual(store.get("workers", "T12"), marked);
  assert.deepEqual(store.meta(), scene.meta);
});

test("demo reset restores the 18:15 scene on loopback even with a network HOST", async (t) => {
  const store = createStore({ persist: false });
  store.setMeta({ now: "2026-12-22T10:00:00Z", scene_step: 4 });
  store.insert("findings", { id: "C-old", state: "whatsapp_enviado" });
  const previous = process.env.HOST;
  process.env.HOST = "0.0.0.0";
  t.after(() => {
    if (previous === undefined) delete process.env.HOST;
    else process.env.HOST = previous;
  });
  const { server } = await start({ port: 0, store, reset: true });
  t.after(() => server.close());
  assert.equal(store.meta().now, "2026-12-21T21:15:00Z");
  assert.equal(store.meta().scene_step, 1);
  assert.deepEqual(store.all("findings"), []);
  assert.ok(store.all("messages").length > 0);
  assert.equal(server.address().address, "127.0.0.1");
});

test("a busy demo port leaves the previous scene intact", async (t) => {
  const { server } = await start({ port: 0, store: createStore({ persist: false }), reset: true });
  t.after(() => server.close());
  const store = createStore({ persist: false });
  store.setMeta({ now: "2026-12-22T10:00:00Z", scene_step: 4 });
  const before = store.snapshot();
  await assert.rejects(start({ port: server.address().port, store, reset: true }), { code: "EADDRINUSE" });
  assert.deepEqual(store.snapshot(), before);
});
