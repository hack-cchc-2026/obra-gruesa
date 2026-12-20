import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { start } from "../main.mjs";
import { createStore } from "../../store/store.mjs";

process.env.LLM_MODE = "cache";

let server;
let base;

before(async () => {
  delete process.env.ELEVENLABS_API_KEY;
  ({ server } = await start({ port: 0, store: createStore({ persist: false }) }));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); });

async function post(path, body, headers = {}) {
  const res = await fetch(base + path, {
    method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body || {}),
  });
  return { status: res.status, json: await res.json() };
}

test("the hoja is a Spanish 404 before the adicional is registered and Respaldo N° 07 after", async () => {
  await post("/api/scene/reset");
  const before = await fetch(`${base}/api/adicionales/07/respaldo`);
  assert.equal(before.status, 404);
  assert.match(await before.text(), /No hay un adicional registrado/);

  const { json } = await post("/api/llamadas/ejemplos/adicional", { ensayo: true });
  const { json: answered } = await post(`/api/llamadas/${json.llamada_id}/contestar`);
  const done = await post(`/api/llamadas/${json.llamada_id}/herramientas/registrar_adicional`, { message_id: "M16" },
    { "x-call-session": answered.session });
  assert.equal(done.status, 200);

  const res = await fetch(`${base}/api/adicionales/07/respaldo`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /text\/html/);
  const html = await res.text();
  assert.match(html, /Respaldo N° 07/);
  assert.match(html, /Hall 2º piso/);
  assert.match(html, /Marcela Díaz, Nicolás Vera/);
  assert.match(html, /9 HH/);
  assert.match(html, /el mandante/);
  assert.match(html, /17:40/);
  assert.doesNotMatch(html, /\$|CLP|pesos/);

  const hh = await fetch(`${base}/api/adicionales/adicional-M16/hh`).then((r) => r.json());
  assert.equal(hh.hh, 9);
  assert.deepEqual(hh.rango, { min: 9, max: 9 });
});
