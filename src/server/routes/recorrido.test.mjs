import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { createFakeClock } from "../../avisos/reloj.mjs";
import { configureAvisosService } from "../../avisos/servicio.mjs";
import { createStore } from "../../store/store.mjs";
import { start } from "../main.mjs";

const ESTADO = {
  obra: {
    items: [
      { id: "P02", name: "Revestimiento escalera" },
      { id: "P07", name: "Tabiquería oficina 7" },
    ],
  },
  en_proceso: false,
  manana: [
    {
      id: "M1", item_id: "P02", commitment_id: "K01", date: "2026-12-22", status: "en_riesgo",
      reasons: [{ type: "acceso_bloqueado", text: "La escalera es el único acceso al 2º piso", refs: ["P03", "P04"] }],
      ready: [{ text: "Frente despejado", change_id: "C01" }],
      follow: [{ to_id: "A03", channel: "whatsapp", text: "Luis, mañana entran a la escalera." }],
      blocked_by: null,
    },
    {
      id: "M2", item_id: "P07", commitment_id: "K02", date: "2026-12-22", status: "confirmar",
      reasons: [{ type: "restriccion_pendiente", text: "Protocolo de la canalización sin firmar (R07)", refs: ["R07"] }],
      ready: [],
      follow: [],
      blocked_by: "M1",
    },
  ],
};

let server;
let upstream;
let base;
let sinPrototipo;

const get = async (path) => {
  const res = await fetch(base + path);
  return { status: res.status, json: await res.json().catch(() => null) };
};

before(async () => {
  upstream = createServer((req, res) => {
    if (req.url === "/api/estado") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(ESTADO));
    } else {
      res.writeHead(404); res.end();
    }
  });
  await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));
  process.env.RECORRIDO_URL = `http://127.0.0.1:${upstream.address().port}`;
  const store = createStore({ persist: false });
  ({ server } = await start({ port: 0, store }));
  // Replace the real-clock aviso timers so the test process can exit.
  configureAvisosService(store, { clock: createFakeClock("2026-12-22T08:00:00.000Z") });
  base = `http://127.0.0.1:${server.address().port}`;
  sinPrototipo = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server?.closeAllConnections(); server?.close();
  upstream?.closeAllConnections(); upstream?.close();
});

test("the bridge adapts prototype tomorrow cards into /manana findings", async () => {
  const { status, json } = await get("/api/recorrido/manana");
  assert.equal(status, 200);
  assert.equal(json.total, 2);
  const [first, second] = json.findings;
  assert.equal(first.id, "R-M1");
  assert.equal(first.item_id, "P02");
  assert.equal(first.status, "en_riesgo");
  assert.equal(first.severity, 1);
  assert.equal(first.item_name, "Revestimiento escalera");
  assert.equal(first.action.kind, "whatsapp");
  assert.equal(first.action.to_id, "A03");
  assert.match(first.action.label, /^WhatsApp a /);
  assert.equal(second.id, "R-M2");
  assert.equal(second.status, "en_riesgo");
  assert.equal(second.severity, 2);
  assert.equal(second.blocked_by, "R-M1");
  assert.equal(second.action, null);
});

test("the bridge answers 502 without the prototype server", async () => {
  const previous = process.env.RECORRIDO_URL;
  process.env.RECORRIDO_URL = "http://127.0.0.1:1";
  try {
    const { status, json } = await get("/api/recorrido/manana");
    assert.equal(status, 502);
    assert.match(json.error, /recorridos no responde/);
  } finally {
    process.env.RECORRIDO_URL = previous;
  }
});
