import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validarObservacion } from "./observacion.mjs";
import * as ordenCompra from "./orden_compra.mjs";
import * as plano from "./plano.mjs";
import * as gantt from "./gantt.mjs";
import * as planificacion from "./planificacion.mjs";
import * as foto from "./foto.mjs";
import * as whatsapp from "./whatsapp.mjs";

const obra = JSON.parse(await readFile(new URL("../../data/obra.json", import.meta.url), "utf8"));
const ejemplo = JSON.parse(await readFile(new URL("../../data/fixtures/fuentes/ejemplo.json", import.meta.url), "utf8"));
// Same instant for every upload: ids must not depend on the clock moving.
const ctx = { obra, now: () => new Date("2026-12-21T20:00:00Z"), paso() {} };

const casos = [
  [ordenCompra, ["uno.pdf", "dos.pdf"]],
  [plano, ["lamina-a.pdf", "lamina-b.pdf"]],
  [gantt, ["carta-1.xlsx", "carta-2.xlsx"]],
  [planificacion, ["planificacion-lunes.xlsx", "planificacion-martes.xlsx"]],
  [foto, ["obra-1.jpg", "obra-2.jpg"]],
];

for (const [mod, [a, b]] of casos) {
  test(`${mod.agente.tipo}: two uploads give distinct source and observation ids`, async () => {
    const corridas = [await mod.procesar({ nombre: a }, ctx), await mod.procesar({ nombre: b }, ctx), await mod.procesar({ nombre: a }, ctx)];
    const fuentes = corridas.map((r) => r.fuente.id);
    assert.equal(new Set(fuentes).size, 3, `fuentes repetidas: ${fuentes.join(", ")}`);
    const obs = corridas.flatMap((r) => r.observaciones);
    assert.equal(new Set(obs.map((o) => o.id)).size, obs.length, "observaciones repetidas");
    for (const r of corridas) {
      for (const o of r.observaciones) {
        assert.equal(o.fuente_id, r.fuente.id, `${o.id} apunta a otra fuente`);
        assert.deepEqual(validarObservacion(o), []);
      }
    }
  });
}

test("a purchase order upload labels the OC-0412 data as an example, not an extraction", async () => {
  const nombre = "orden-proveedor.pdf";
  const { fuente } = await ordenCompra.procesar({ nombre }, ctx);
  assert.equal(fuente.archivo, nombre);
  assert.match(fuente.resumen, /^Datos de ejemplo \(OC-0412\), no extraídos de tu archivo/);

  const { fuente: original } = await ordenCompra.procesar({ ejemplo: true }, ctx);
  assert.deepEqual(original, ejemplo.fuentes.find((f) => f.tipo === "orden_compra"));
});

test("the example run keeps the example source ids", async () => {
  for (const [mod] of casos) {
    const r = await mod.procesar({ nombre: "x", ejemplo: true }, ctx);
    assert.ok(ejemplo.fuentes.some((f) => f.id === r.fuente.id), `${mod.agente.tipo}: ${r.fuente.id} no es del ejemplo`);
  }
});

test("whatsapp: two chat uploads give distinct chat, message and observation ids", async () => {
  const contenido = "21/12/26, 14:10 - Marcela Díaz: P03 quedó al 30%.";
  const corridas = [await whatsapp.procesar({ nombre: "uno.txt", contenido }, ctx), await whatsapp.procesar({ nombre: "dos.txt", contenido }, ctx), await whatsapp.procesar({ nombre: "uno.txt", contenido }, ctx)];
  assert.equal(new Set(corridas.map((r) => r.fuente.id)).size, 3, "chats repetidos");
  const mensajes = corridas.flatMap((r) => r.mensajes.map((m) => m.id));
  assert.equal(new Set(mensajes).size, mensajes.length, `mensajes repetidos: ${mensajes.length} con ${new Set(mensajes).size} IDs`);
  const obs = corridas.flatMap((r) => r.observaciones);
  assert.equal(obs.length, 3);
  assert.equal(new Set(obs.map((o) => o.id)).size, obs.length, `observaciones repetidas: ${obs.length} con ${new Set(obs.map((o) => o.id)).size} IDs`);
  for (const r of corridas) {
    const ids = new Set(r.mensajes.map((m) => m.id));
    for (const o of r.observaciones) {
      assert.ok(ids.has(o.fuente_id), `${o.id} apunta a un mensaje de otra subida`);
      assert.deepEqual(validarObservacion(o), []);
    }
  }
});

test("whatsapp: the example run keeps the example message ids", async () => {
  const r = await whatsapp.procesar({ ejemplo: true }, ctx);
  const ejemploIds = new Set(ejemplo.fuentes.filter((f) => f.tipo === "whatsapp").map((f) => f.id));
  assert.deepEqual(new Set(r.mensajes.map((m) => m.id)), ejemploIds);
  assert.ok(r.observaciones.every((o) => ejemploIds.has(o.fuente_id)));
});
