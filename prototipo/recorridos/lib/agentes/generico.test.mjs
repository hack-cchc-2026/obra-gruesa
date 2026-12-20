import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { FuenteInvalida } from "../fuentes.mjs";
import { agenteDesdeFicha, agentesCreados, guardarFicha } from "./generico.mjs";
import { validarObservacion } from "./observacion.mjs";

const obra = JSON.parse(await fs.readFile(new URL("../../data/obra.json", import.meta.url), "utf8"));
const now = () => new Date("2026-12-21T15:00:00Z");
const ficha = {
  tipo: "guia_despacho", nombre: "Agente guía de despacho", descripcion: "Lee las guías de despacho.",
  acepta: [".txt", ".pdf"], instrucciones: "Busca qué material llegó y para qué partida.", estado: "borrador",
  creado_at: "2026-12-21T14:00:00Z", ejemplo: { archivo: "g.txt", simulado: true, observaciones: [] },
};
const leida = (extra) => ({ item_id: null, front_id: null, constraint_id: null, dice: "informa", avance_pct: null, texto: "Llegó la madera.", cita: null, confianza: 0.8, ...extra });

test("the generic agent keeps only observations that point at the obra, and asks with a cacheKey", async () => {
  const calls = [];
  const ask = async (req) => {
    calls.push(req);
    return { resumen: "Guía de 16 huellas", observaciones: [leida({ item_id: "P02", constraint_id: "R01" }), leida({ item_id: "P99" }), leida({ item_id: "P02", confianza: 7, avance_pct: 140, dice: "avance" })] };
  };
  const { agente, procesar } = agenteDesdeFicha(ficha);
  assert.equal(agente.tipo, "guia_despacho");
  assert.equal(agente.usa_modelo, true);
  const { fuente, observaciones } = await procesar({ nombre: "guia.txt", contenido: "16 huellas", simulado: true }, { obra, ask, now, paso() {} });
  assert.match(calls[0].cacheKey, /^agente-guia_despacho-[0-9a-f]{12}$/);
  assert.deepEqual(calls[0].images, []);
  assert.equal(observaciones.length, 2, "P99 is not a partida of the obra");
  for (const o of observaciones) assert.deepEqual(validarObservacion(o), []);
  assert.equal(observaciones[1].confianza, 1);
  assert.equal(observaciones[1].avance_pct, 100);
  assert.equal(fuente.tipo, "guia_despacho");
  assert.equal(fuente.n_observaciones, 2);
  assert.equal(fuente.simulado, true);
  assert.equal(fuente.recibido_at, "2026-12-21T15:00:00.000Z");
});

test("the generic agent refuses a file its ficha does not accept", async () => {
  const { procesar } = agenteDesdeFicha(ficha);
  await assert.rejects(procesar({ nombre: "foto.png", contenido: "x", archivo: "/tmp/foto.png" }, { obra, ask: null, now, paso() {} }), FuenteInvalida);
});

test("an image goes to the model as a file, not as text", async () => {
  let req;
  const { procesar } = agenteDesdeFicha({ ...ficha, acepta: [".png"] });
  await procesar({ nombre: "guia.png", archivo: "/tmp/subida/guia.png", contenido: Buffer.from([1, 2]) }, { obra, ask: async (r) => { req = r; return { resumen: "", observaciones: [] }; }, now, paso() {} });
  assert.deepEqual(req.images, ["/tmp/subida/guia.png"]);
});

test("uploaded PDF and image bytes reach the model as temporary attachments", async () => {
  const { procesar } = agenteDesdeFicha({ ...ficha, acepta: [".pdf", ".png"] });
  for (const nombre of ["guia.pdf", "foto.png"]) {
    const contenido = Buffer.from("synthetic attachment");
    let attachment;
    const result = await procesar({ nombre, contenido }, { obra, now, paso() {}, ask: async ({ images }) => {
      assert.equal(images.length, 1);
      [attachment] = images;
      assert.equal(path.extname(attachment), path.extname(nombre));
      assert.deepEqual(await fs.readFile(attachment), contenido);
      return { resumen: "Adjunto leído", observaciones: [] };
    } });
    assert.equal(result.fuente.resumen, "Adjunto leído");
    await assert.rejects(fs.access(attachment), { code: "ENOENT" });
  }
});

test("agentesCreados loads only active fichas, as agents of section 2", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "fichas-"));
  await guardarFicha(ficha, dir);
  await guardarFicha({ ...ficha, tipo: "factura", nombre: "Agente factura", estado: "activo" }, dir);
  const agentes = await agentesCreados({ dir });
  assert.deepEqual(agentes.map((a) => a.agente.tipo), ["factura"]);
  assert.equal(typeof agentes[0].procesar, "function");
});

test("agentesCreados gives no agents when data/agentes does not exist", async () => {
  assert.deepEqual(await agentesCreados({ dir: path.join(os.tmpdir(), "no-existe-fichas") }), []);
});

test("the committed demo ficha is active and its example observations are valid", async () => {
  const demo = JSON.parse(await fs.readFile(new URL("../../data/agentes/guia_despacho.json", import.meta.url), "utf8"));
  assert.equal(demo.estado, "activo");
  assert.equal(demo.simulado, true);
  assert.ok(demo.ejemplo.observaciones.length > 0);
  for (const o of demo.ejemplo.observaciones) assert.deepEqual(validarObservacion(o), [], o.id);
});

test("after a restart, a fresh registry loads the active fichas of data/agentes as agents", async () => {
  const { cargarRegistro } = await import("./registro.mjs");
  const ejemplo = JSON.parse(await fs.readFile(new URL("../../data/fixtures/fuentes/ejemplo.json", import.meta.url), "utf8"));
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "fichas-registro-"));
  await guardarFicha({ ...ficha, tipo: "factura", nombre: "Agente factura", estado: "activo" }, dir);
  await guardarFicha({ ...ficha, tipo: "boleta", nombre: "Agente boleta" }, dir);
  const registro = await cargarRegistro({ ejemplo, fichasDir: dir });
  assert.equal(registro.porTipo("factura")?.agente.nombre, "Agente factura");
  assert.equal(registro.porTipo("boleta"), null, "a draft is not an agent");
  const real = await cargarRegistro({ ejemplo });
  assert.equal(real.porTipo("guia_despacho")?.agente.creado, true, "the committed demo ficha loads by default");
});

test("the demo example uploaded without a label is still marked simulated", async () => {
  const contenido = await fs.readFile(new URL("../../data/fixtures/agentes/guia-despacho-simulada.txt", import.meta.url));
  let fuente;
  const { procesar } = agenteDesdeFicha({ ...ficha, acepta: [".txt"] });
  ({ fuente } = await procesar({ nombre: "guia.txt", contenido }, { obra, ask: async () => ({ resumen: "", observaciones: [] }), now, paso() {} }));
  assert.equal(fuente.simulado, true);
});
