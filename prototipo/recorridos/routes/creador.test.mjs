import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { crearRutas } from "./creador.mjs";

const obra = JSON.parse(await fs.readFile(new URL("../data/obra.json", import.meta.url), "utf8"));
const EJEMPLOS = new URL("../data/fixtures/agentes/", import.meta.url).pathname;
const now = () => new Date("2026-12-21T15:00:00Z");

const fakeAsk = async ({ cacheKey }) => cacheKey.startsWith("creador-")
  ? { descripcion: "Lee guías de despacho.", instrucciones: "Busca qué material llegó.", acepta: [".txt"] }
  : { resumen: "Guía simulada", observaciones: [{ item_id: "P02", front_id: null, constraint_id: "R01", dice: "informa", avance_pct: null, texto: "Llegó la madera.", cita: "16 huellas", confianza: 0.9 }] };

async function setup() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "creador-"));
  const registrados = [];
  const routes = crearRutas({ fichasDir: path.join(tmp, "agentes"), subidasDir: path.join(tmp, "subidas"), ejemplosDir: EJEMPLOS, obra, ask: fakeAsk, now });
  const ctx = { send: (res, status, body) => Object.assign(res, { status, body }), registro: { registrar: (m) => registrados.push(m) } };
  async function call(method, url, body = "") {
    const u = new URL(url, "http://localhost");
    for (const [m, re, handler] of routes) {
      const match = u.pathname.match(re);
      if (match && m === method) {
        const res = {};
        await handler(Readable.from(body ? [Buffer.from(body)] : []), res, u, match.slice(1), ctx);
        return res;
      }
    }
    throw new Error(`no route ${method} ${url}`);
  }
  return { tmp, call, registrados };
}

test("POST /api/agentes/crear proposes a draft ficha and returns its test on the example", async () => {
  const { call } = await setup();
  const ejemplo = await fs.readFile(path.join(EJEMPLOS, "guia-despacho-simulada.txt"));
  const res = await call("POST", `/api/agentes/crear?nombre_tipo=${encodeURIComponent("Guía de despacho")}&archivo=guia.txt`, ejemplo);
  assert.equal(res.status, 200);
  assert.equal(res.body.ficha.estado, "borrador");
  assert.equal(res.body.ficha.simulado, true, "the known simulated example is labeled");
  assert.equal(res.body.prueba.observaciones.length, 1);
  assert.deepEqual(res.body.ficha.ejemplo.observaciones, res.body.prueba.observaciones);
});

test("a new upload that is not the demo example is not marked simulated", async () => {
  const { call } = await setup();
  const res = await call("POST", "/api/agentes/crear?nombre_tipo=Factura&archivo=f.txt", "Factura 123");
  assert.equal(res.status, 200);
  assert.equal(res.body.ficha.simulado, undefined);
  assert.equal(res.body.prueba.fuente.simulado, false);
});

test("POST /api/agentes/crear refuses audio with 400 and a plain message", async () => {
  const { call } = await setup();
  const res = await call("POST", "/api/agentes/crear?nombre_tipo=Nota&archivo=nota.opus", "x");
  assert.equal(res.status, 400);
  assert.match(res.body.mensaje, /Audio y video/);
});

test("activating writes data/agentes/<tipo>.json as activo and registers the agent", async () => {
  const { tmp, call, registrados } = await setup();
  await call("POST", `/api/agentes/crear?nombre_tipo=${encodeURIComponent("Guía de despacho")}&archivo=guia.txt`, "Guía 1");
  const res = await call("POST", "/api/agentes/guia_despacho/activar");
  assert.equal(res.status, 200);
  const saved = JSON.parse(await fs.readFile(path.join(tmp, "agentes", "guia_despacho.json"), "utf8"));
  assert.equal(saved.estado, "activo");
  assert.equal(registrados[0].agente.tipo, "guia_despacho");
  const list = await call("GET", "/api/agentes/creados");
  assert.deepEqual(list.body.agentes.map((f) => [f.tipo, f.estado]), [["guia_despacho", "activo"]]);
});

test("activating a type with no draft answers 404", async () => {
  const { call } = await setup();
  assert.equal((await call("POST", "/api/agentes/factura/activar")).status, 404);
});
