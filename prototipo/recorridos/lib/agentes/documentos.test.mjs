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
const now = () => new Date("2026-12-21T20:00:00Z");
const ctx = (publicados = []) => ({ obra, ask: null, now, paso: (t) => publicados.push(t) });
const ejemplo = { nombre: "ejemplo", ejemplo: true };

const AGENTES = { orden_compra: ordenCompra, plano, gantt, planificacion, foto, whatsapp };

for (const [tipo, mod] of Object.entries(AGENTES)) {
  test(`${tipo}: the example gives its source and valid observations, and logs its steps`, async () => {
    assert.equal(mod.agente.tipo, tipo);
    assert.equal(mod.agente.simulado, tipo !== "whatsapp");
    const publicados = [];
    const { fuente, observaciones, pasos } = await mod.procesar(ejemplo, ctx(publicados));
    assert.equal(fuente.tipo, tipo);
    assert.equal(fuente.simulado, true);
    assert.ok(observaciones.length > 0);
    for (const o of observaciones) {
      assert.deepEqual(validarObservacion(o), [], `${o.id}: ${validarObservacion(o).join("; ")}`);
      assert.equal(o.agente, tipo);
    }
    assert.equal(new Set(observaciones.map((o) => o.id)).size, observaciones.length, "ids repetidos");
    assert.ok(publicados.length > 0);
    assert.deepEqual(pasos.map((p) => p.texto), publicados);
  });
}

test("documents that do not say progress only inform", async () => {
  for (const mod of [ordenCompra, plano, gantt, planificacion]) {
    const { observaciones } = await mod.procesar(ejemplo, ctx());
    for (const o of observaciones) {
      assert.equal(o.dice, "informa", o.id);
      assert.equal(o.avance_pct, null, o.id);
    }
  }
});

test("the purchase order informs the timber restriction of the staircase", async () => {
  const { observaciones } = await ordenCompra.procesar(ejemplo, ctx());
  assert.deepEqual(observaciones.map((o) => [o.item_id, o.constraint_id]), [["P02", "R01"]]);
});

test("the plan sheet A-02 informs the six fronts of the 2nd floor", async () => {
  const { observaciones } = await plano.procesar(ejemplo, ctx());
  assert.deepEqual(observaciones.map((o) => o.front_id), ["F04", "F05", "F06", "F07", "F08", "F09"]);
});

test("the Gantt informs the partidas it has running today", async () => {
  const { observaciones } = await gantt.procesar(ejemplo, ctx());
  assert.deepEqual(observaciones.map((o) => o.item_id), ["P01", "P03", "P04", "P06", "P14"]);
});

test("the day plan hands over its planned partidas", async () => {
  const { fuente, planificacion: plan, observaciones } = await planificacion.procesar(ejemplo, ctx());
  assert.equal(plan.fecha, "2026-12-21");
  assert.equal(plan.fuente_id, fuente.id);
  assert.deepEqual(plan.items.map((i) => i.item_id), ["P01", "P03", "P04", "P06", "P07", "P14"]);
  assert.deepEqual(observaciones.map((o) => o.item_id), plan.items.map((i) => i.item_id));
});

test("the loose site photo keeps its light reading of P01", async () => {
  const { observaciones } = await foto.procesar(ejemplo, ctx());
  assert.equal(observaciones.length, 1);
  const [o] = observaciones;
  assert.deepEqual([o.item_id, o.dice, o.confianza, o.evidencia.tipo, o.evidencia.ref], ["P01", "terminado", 0.6, "foto", "/api/fuentes/media/escalera.svg"]);
});

test("an unknown photo or plan sheet is listed without observations", async () => {
  for (const [mod, nombre] of [[foto, "IMG_9999.jpg"], [plano, "A-07-cubierta.pdf"]]) {
    const { fuente, observaciones } = await mod.procesar({ nombre, contenido: "x" }, ctx());
    assert.equal(fuente.archivo, nombre);
    assert.equal(fuente.recibido_at, now().toISOString());
    assert.deepEqual(observaciones, []);
  }
});

test("an uploaded document takes the upload name and time", async () => {
  const { fuente, observaciones } = await ordenCompra.procesar({ nombre: "OC-0999.pdf", contenido: "x" }, ctx());
  assert.equal(fuente.archivo, "OC-0999.pdf");
  assert.equal(fuente.recibido_at, now().toISOString());
  assert.equal(observaciones[0].recibido_at, now().toISOString());
});
