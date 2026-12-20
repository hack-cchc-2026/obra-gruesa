import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { CreadorInvalido, crearAgente, revisarEjemplo, tipoDesdeNombre } from "./creador.mjs";
import { ask } from "../llm.mjs";
import { validarObservacion } from "./observacion.mjs";

const obra = JSON.parse(await fs.readFile(new URL("../../data/obra.json", import.meta.url), "utf8"));
const EJEMPLO = new URL("../../data/fixtures/agentes/guia-despacho-simulada.txt", import.meta.url);
const now = () => new Date("2026-12-21T15:00:00Z");

test("the type a person writes becomes a lower-case id without accents", () => {
  assert.equal(tipoDesdeNombre("Guía de despacho"), "guia_despacho");
  assert.equal(tipoDesdeNombre("Orden de compra"), "orden_compra");
  assert.equal(tipoDesdeNombre("  Factura SII  "), "factura_sii");
  assert.equal(tipoDesdeNombre("2 copias"), "t_2_copias");
});

test("audio and video are refused as examples, with a plain message", () => {
  for (const archivo of ["nota.opus", "audio.m4a", "recorrido.mp4", "clip.MOV"]) {
    assert.throws(() => revisarEjemplo({ nombreTipo: "Guía de despacho", archivo }), (e) => e instanceof CreadorInvalido && /Audio y video/.test(e.message));
  }
});

test("the creator needs a name, an accepted extension and a type without its own factory agent", () => {
  assert.throws(() => revisarEjemplo({ nombreTipo: " ", archivo: "g.txt" }), CreadorInvalido);
  assert.throws(() => revisarEjemplo({ nombreTipo: "Guía", archivo: "g.docx" }), CreadorInvalido);
  assert.throws(() => revisarEjemplo({ nombreTipo: "Orden de compra", archivo: "oc.pdf" }), /Ya hay un agente/);
  assert.equal(revisarEjemplo({ nombreTipo: "Guía de despacho", archivo: "G.PDF" }).ext, ".pdf");
});

test("the proposed ficha is a draft that always accepts the example's extension", async () => {
  const fake = async ({ cacheKey }) => cacheKey.startsWith("creador-")
    ? { descripcion: "Lee guías.", instrucciones: "Busca el material.", acepta: [".pdf", ".docx"] }
    : { resumen: "", observaciones: [] };
  const { ficha } = await crearAgente({ nombreTipo: "Guía de despacho", archivo: "g.txt", contenido: "x", obra, ask: fake, now });
  assert.equal(ficha.estado, "borrador");
  assert.equal(ficha.nombre, "Agente guía de despacho");
  assert.deepEqual(ficha.acepta, [".txt", ".pdf"]);
  assert.equal(ficha.creado_at, "2026-12-21T15:00:00.000Z");
});

test("the demo «Guía de despacho» runs from the cache and its test observations are valid", async () => {
  const prev = process.env.LLM_MODE;
  process.env.LLM_MODE = "cache";
  try {
    const contenido = await fs.readFile(EJEMPLO);
    const { ficha, prueba } = await crearAgente({ nombreTipo: "Guía de despacho", archivo: "guia-despacho-simulada.txt", contenido, simulado: true, obra, ask, now });
    assert.equal(ficha.tipo, "guia_despacho");
    assert.equal(ficha.simulado, true);
    assert.ok(prueba.observaciones.length > 0);
    for (const o of prueba.observaciones) assert.deepEqual(validarObservacion(o), [], o.id);
    assert.ok(prueba.observaciones.some((o) => o.constraint_id === "R01"), "the delivery informs the wood restriction R01");
    assert.ok(prueba.pasos.length >= 3);
  } finally {
    if (prev === undefined) delete process.env.LLM_MODE;
    else process.env.LLM_MODE = prev;
  }
});
