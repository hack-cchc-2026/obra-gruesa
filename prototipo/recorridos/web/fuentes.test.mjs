import assert from "node:assert/strict";
import { test } from "node:test";

import { agruparPorAgente, cleanPhone, rechazoEjemplo } from "./fuentes.js";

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
