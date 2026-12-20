import assert from "node:assert/strict";
import { test } from "node:test";

import { agruparPorAgente, cleanPhone, nombreFuente, rechazoEjemplo, textoFuente } from "./fuentes.js";

test("the bundled guide gets a readable label without changing other filenames", () => {
  assert.equal(nombreFuente("guia-despacho-simulada.txt"), "Guía de despacho de ejemplo");
  assert.equal(nombreFuente("guia-proveedor.pdf"), "guia-proveedor.pdf");
  assert.equal(textoFuente("Maderas del Valle (subcontrato simulado)"), "Maderas del Valle (subcontrato de referencia)");
});

test("a WhatsApp contact needs 8 to 15 digits and keeps only the leading plus", () => {
  assert.equal(cleanPhone("+56 9 1234 5678"), "+56912345678");
  assert.equal(cleanPhone("(9) 1234-5678"), "912345678");
  assert.equal(cleanPhone("1234567"), null);
  assert.equal(cleanPhone("1234567890123456"), null);
  assert.equal(cleanPhone("+56 9 abc"), null);
  assert.equal(cleanPhone(""), null);
});

test("audio and video are refused as an example of a new source; PDF, image, CSV and text pass", () => {
  assert.match(rechazoEjemplo({ name: "nota.opus", type: "" }), /Audio y video/);
  assert.match(rechazoEjemplo({ name: "clip.bin", type: "video/mp4" }), /Audio y video/);
  assert.match(rechazoEjemplo({ name: "guia.docx", type: "" }), /PDF/);
  for (const name of ["g.pdf", "g.JPG", "g.png", "g.csv", "g.txt"]) assert.equal(rechazoEjemplo({ name, type: "" }), null);
});

const at = (h) => `2026-12-21T${String(h).padStart(2, "0")}:00:00Z`;
const fuente = (id, tipo, h, extra = {}) => ({ id, tipo, titulo: `T ${id}`, archivo: `${id}.pdf`, recibido_at: at(h), simulado: true, ...extra });

test("«Ver fuentes cargadas» groups by agent, newest first, with at most the last 5 files", () => {
  const fuentes = [1, 2, 3, 4, 5, 6, 7].map((h) => fuente(`w${h}`, "whatsapp", h, { archivo: undefined }));
  const data = { fuentes: [...fuentes, fuente("oc", "orden_compra", 9)], evidencias: [{ fuente_id: "oc" }, { fuente_id: "oc" }, { fuente_id: "w7" }] };
  const groups = agruparPorAgente(data);
  assert.deepEqual(groups.map((g) => g.nombre), ["Agente WhatsApp", "Agente órdenes de compra"]);
  const [wsp, oc] = groups;
  assert.equal(wsp.total, 7);
  assert.deepEqual(wsp.archivos.map((a) => a.id), ["w7", "w6", "w5", "w4", "w3"]);
  assert.equal(wsp.archivos[0].nombre, "T w7", "a message without a file shows its title");
  assert.equal(wsp.archivos[0].observaciones, 1);
  assert.equal(oc.archivos[0].observaciones, 2);
  assert.equal(oc.archivos[0].estado, "listo");
});

test("the video has no observation count in /api/fuentes, so none is shown", () => {
  const [video] = agruparPorAgente({ fuentes: [fuente("v", "video", 1)], evidencias: [] });
  assert.equal(video.archivos[0].observaciones, null);
});

test("a created agent gets its own group with its test example, and uploads in flight keep their status", () => {
  const ficha = { tipo: "guia_despacho", nombre: "Agente guía de despacho", estado: "activo", creado_at: at(8), ejemplo: { archivo: "guia.txt", simulado: true, observaciones: [{}, {}, {}] } };
  const data = { fuentes: [fuente("g1", "guia_despacho", 10, { n_observaciones: 2 })], evidencias: [] };
  const pendientes = [{ id: "s1", tipo: "guia_despacho", nombre: "guia-2.pdf", recibido_at: at(11), estado: "procesando" }, { id: "s2", tipo: "", nombre: "x.bin", recibido_at: at(12), estado: "error", mensaje: "No reconozco" }];
  const groups = agruparPorAgente(data, [ficha], pendientes);
  const guia = groups.find((g) => g.tipo === "guia_despacho");
  assert.equal(guia.nombre, "Agente guía de despacho");
  assert.deepEqual(guia.archivos.map((a) => [a.nombre, a.estado, a.observaciones]), [["guia-2.pdf", "procesando", null], ["g1.pdf", "listo", 2], ["guia.txt", "listo", 3]]);
  assert.equal(groups.find((g) => g.tipo === "").archivos[0].estado, "error");
});

test("a WhatsApp chat is one box per upload, with the observations of all its messages", async () => {
  const { procesar } = await import("../lib/agentes/whatsapp.mjs");
  const { fuentesDe, evidenciasDe } = await import("../lib/orquestador.mjs");
  const { emptyFuentes, withEjemplo } = await import("../lib/fuentes.mjs");
  const { readFile } = await import("node:fs/promises");
  const obra = JSON.parse(await readFile(new URL("../data/obra.json", import.meta.url), "utf8"));
  let data = emptyFuentes();
  const subidas = [];
  const chat = { nombre: "chat-obra.txt", contenido: "21/12/26, 14:10 - Marcela Díaz: P03 quedó al 30%.\n21/12/26, 14:11 - Jorge Muñoz: P04 quedó terminado." };
  for (const [entrada, h] of [[{ nombre: "ejemplo", ejemplo: true }, 9], [chat, 20], [chat, 21]]) {
    const r = await procesar(entrada, { obra, now: () => new Date(at(h)), paso() {} });
    const leidas = fuentesDe(r);
    subidas.push(r);
    data = withEjemplo(data, { fuentes: leidas, evidencias: evidenciasDe(r.observaciones, leidas) });
  }
  const others = [1, 2, 3, 4].map((h) => fuente(`oc${h}`, "orden_compra", h));
  data = withEjemplo(data, { fuentes: others });
  const wsp = agruparPorAgente(data).find((g) => g.tipo === "whatsapp");
  assert.equal(wsp.total, 3, "one box per upload, not per message");
  const [segundo, primero, ejemploChat] = wsp.archivos;
  assert.notEqual(segundo.id, primero.id);
  assert.equal(segundo.nombre, "chat-obra.txt");
  assert.equal(primero.nombre, "chat-obra.txt");
  for (const [box, r] of [[segundo, subidas[2]], [primero, subidas[1]], [ejemploChat, subidas[0]]]) {
    assert.equal(box.id, r.fuente.id);
    const esperadas = evidenciasDe(r.observaciones, fuentesDe(r)).length;
    assert.ok(esperadas > 0);
    assert.equal(box.observaciones, esperadas);
    assert.deepEqual(box.mensajes.map((m) => m.id).sort(), r.mensajes.map((m) => m.id).sort());
  }
});
