import { test } from "node:test";
import assert from "node:assert/strict";
import { get } from "node:http";
import { start } from "./main.mjs";
import { createStore } from "../store/store.mjs";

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
  for (const file of ["..%2F..%2Fpackage.json", "%2e%2e%2ffotos%2ffoto-01.jpg",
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
