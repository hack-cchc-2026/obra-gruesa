import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { test } from "node:test";
import { routes } from "./llamadas.mjs";

test("a photo reminder carries the worker and preserves the phone access gate", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, { body }) => {
    assert.deepEqual(JSON.parse(body), {
      to_actor_id: "A06", motivo: "foto_pendiente", contexto: { worker_id: "T16" }, ensayo: true,
    });
    return Response.json({ llamada_id: "one", transporte: "webrtc", destinatario: "Pedro Vidal",
      derivacion: { trabajador: "Daniel Toribio", motivo: "sin_numero" } });
  });
  const path = "/api/llamadas/marcajes";
  const [, , handler] = routes.find(([verb, pattern]) => verb === "POST" && pattern.test(path));
  const req = Readable.from(['{"capataz_id":"A06","worker_id":"T16","motivo":"foto_pendiente"}']);
  req.headers = { host: "localhost", "content-type": "application/json", "x-forwarded-for": "192.0.2.1" };
  req.socket = { remoteAddress: "127.0.0.1" };
  const response = await handler(req, {}, new URL(path, "http://localhost"), [], {
    send: (_res, status, body) => ({ status, body }),
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.llamada_id, "one");
  assert.equal(response.body.transporte, "webrtc");
  assert.equal(response.body.destinatario, "Pedro Vidal");
  assert.deepEqual(response.body.derivacion, { trabajador: "Daniel Toribio", motivo: "sin_numero" });
  globalThis.fetch.mock.mockImplementation(async () => new Response(null, { status: 404 }));
  const fallback = Readable.from(['{"capataz_id":"A06","worker_id":"T16","motivo":"foto_pendiente"}']);
  fallback.headers = req.headers;
  fallback.socket = req.socket;
  const local = await handler(fallback, {}, new URL(path, "http://localhost"), [], {
    send: (_res, status, body) => ({ status, body }),
  });
  assert.equal(local.status, 200);
  assert.equal(local.body.transporte, "webrtc");
  assert.equal(local.body.destinatario, "Pedro Vidal");
  assert.equal(local.body.derivacion.trabajador, "Daniel Toribio");
  assert.match(local.body.apertura, /Daniel Toribio/);
});

test("attendance proxy rejects remote HTTP before making any upstream request", async (t) => {
  const previous = process.env.TORRE_LLAMADAS_URL;
  process.env.TORRE_LLAMADAS_URL = "http://torre.example";
  t.after(() => {
    if (previous === undefined) delete process.env.TORRE_LLAMADAS_URL;
    else process.env.TORRE_LLAMADAS_URL = previous;
  });
  const upstream = t.mock.method(globalThis, "fetch", async () => new Response("{}"));
  const path = "/api/llamadas/marcajes";

  for (const method of ["GET", "POST"]) {
    const [, , handler] = routes.find(([verb, pattern]) => method === verb && pattern.test(path));
    const req = Readable.from(['{"capataz_id":"A06"}']);
    req.headers = { host: "localhost", "content-type": "application/json" };
    req.socket = { remoteAddress: "127.0.0.1" };
    const response = await handler(req, {}, new URL(path, "http://localhost"), [], {
      send: (_res, status, body) => ({ status, body }),
    });
    assert.equal(response.status, 502, method);
    assert.match(response.body.mensaje, /HTTPS/, method);
  }
  assert.equal(upstream.mock.callCount(), 0);

  const [, , list] = routes.find(([verb, pattern]) => verb === "GET" && pattern.test(path));
  for (const base of ["http://127.0.0.1:4100", "https://torre.example"]) {
    process.env.TORRE_LLAMADAS_URL = base;
    const response = await list({}, {}, null, [], { send: (_res, status) => status });
    assert.equal(response, 200);
    assert.equal(upstream.mock.calls.at(-1).arguments[0], `${base}${path}`);
  }
});
