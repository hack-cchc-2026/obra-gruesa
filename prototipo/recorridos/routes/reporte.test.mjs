import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { forecast } from "../web/holguras.js";
import { parseDecisiones, planConDecisiones, reporteDiario, reporteHtml, routes } from "./reporte.mjs";

const json = async (p) => JSON.parse(await readFile(new URL(p, import.meta.url), "utf8"));
const obra = await json("../data/obra.json");
const plan_update = await json("../data/fixtures/plan_update.json");
const manana = await json("../data/fixtures/manana.json");
const ejemplo = await json("../data/fixtures/fuentes/ejemplo.json");
const template = await readFile(new URL("../web/reporte.html", import.meta.url), "utf8");

const fuentes = {
  fuentes: [...ejemplo.fuentes, { id: "video-r2", tipo: "video", titulo: "Recorrido en video · r2.mp4", recibido_at: "2026-12-21T14:00:00Z", simulado: false }],
  evidencias: ejemplo.evidencias, planificacion: ejemplo.planificacion ?? null,
};
const vigentes = {
  razonamiento: "cache", pendientes: 0,
  revisiones: [
    { id: "C01", item_id: "P01", front_id: "F03", titulo: "Retiro revestimiento escalera", recomendacion: { opcion: "aceptar", fuente_ids: [ejemplo.fuentes[0].id] }, comentarios: [{ caso: "con_avance", texto: "Cumple la meta de hoy" }], razonamiento: "cache" },
    { id: "C05", item_id: "P03", titulo: "Canalización eléctrica oficina 7", recomendacion: { opcion: "por_revisar", fuente_ids: [] }, comentarios: [], razonamiento: "cache" },
    { id: "fuentes-P06", item_id: "P06", titulo: "Aseo final dormitorio 2", recomendacion: { opcion: "rechazar", fuente_ids: [] }, comentarios: [], razonamiento: "reglas" },
  ],
};
const state = { plan_update, manana, changes: [], aceptado: null };

test("the page's decisions arrive as id:decision pairs and anything else is dropped", () => {
  assert.deepEqual(parseDecisiones("C01:aceptado,C05:rechazado,fuentes-P06:por_revisar"), { C01: "aceptado", C05: "rechazado", "fuentes-P06": "por_revisar" });
  assert.deepEqual(parseDecisiones("C01:borrado,<x>:aceptado,C02"), {});
  assert.deepEqual(parseDecisiones(null), {});
});

test("before the OT accepts, the report is a draft with the page's decisions applied to the proposal", () => {
  const d = reporteDiario({ obra, state, fuentes, vigentes, decisiones: { C01: "rechazado", C05: "aceptado" } });
  assert.equal(d.estado.aceptado, false);
  assert.match(d.estado.texto, /Borrador/);
  assert.deepEqual([d.decisiones.aceptadas, d.decisiones.rechazadas, d.decisiones.por_revisar, d.decisiones.sin_revisar], [1, 1, 0, 1]);
  assert.equal(d.partidas.find((p) => p.id === "P01").estado, "Rechazado hoy", "a rejected change loses its stamp");
  assert.equal(d.generado_sin_modelo, true);
});

test("after the OT accepts, the report uses the accepted plan and decisions and ignores the page's", () => {
  const plan_aceptado = planConDecisiones(plan_update, { C01: "por_revisar" });
  const accepted = { ...state, aceptado: { accepted_at: "2026-12-21T21:30:00Z", accepted_by: "A01" }, plan_aceptado, decisiones: { C01: "por_revisar", C05: "aceptado" } };
  const d = reporteDiario({ obra, state: accepted, fuentes, vigentes, decisiones: { C01: "rechazado" } });
  assert.equal(d.estado.aceptado, true);
  assert.equal(d.estado.texto, "Programa aceptado por Camila Rojas a las 18:30");
  assert.deepEqual([d.decisiones.aceptadas, d.decisiones.rechazadas, d.decisiones.por_revisar], [1, 0, 1]);
  assert.equal(d.partidas.find((p) => p.id === "P01").estado, "Por revisar");
});

test("delays and the milestone come from the same forecast as the Programa tab", () => {
  const d = reporteDiario({ obra, state, fuentes, vigentes });
  const f = forecast(obra, plan_update);
  assert.equal(d.atrasos.length, f.rows.filter((r) => r.delay > 0).length);
  assert.equal(d.hito.nombre, f.milestone.item.name);
  assert.equal(d.hito.atrasado, Boolean(f.milestone.shift));
  if (d.atrasos.length > 1) assert.ok(d.atrasos[0].critica || !d.atrasos.some((a) => a.critica), "critical delays come first");
});

test("tomorrow's warnings, the planning comments and the cited sources come from the day's state", () => {
  const d = reporteDiario({ obra, state, fuentes, vigentes });
  assert.equal(d.avisos.length, manana.length);
  for (const a of d.avisos) assert.ok(!a.motivo || /[.!?»"]$/.test(a.motivo), `a warning ends its sentence: ${a.motivo}`);
  assert.deepEqual(d.comentarios[0], { partida: "Retiro revestimiento escalera", texto: "Cumple la meta de hoy" });
  assert.deepEqual(d.fuentes.map((x) => x.titulo), [ejemplo.fuentes[0].titulo, "Recorrido en video · r2.mp4"], "only cited sources and the walkthrough");
});

test("the sheet fills the A4 template, escapes text and groups sources of the same kind", () => {
  const d = reporteDiario({ obra, state, fuentes, vigentes });
  d.comentarios.push({ partida: "<script>", texto: "x" });
  d.fuentes.push({ titulo: "WhatsApp · Luis (capataz)", recibido: "21 dic 09:12", simulado: true }, { titulo: "WhatsApp · Jorge (capataz)", recibido: "21 dic 10:20", simulado: true });
  const html = reporteHtml(d, template);
  assert.match(html, /@page \{ size: A4/);
  assert.equal((html.match(/<main class="sheet">/g) ?? []).length, 1);
  assert.doesNotMatch(html, /<!-- HOJA -->/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<b><script>/);
  assert.match(html, /<li><b>WhatsApp<\/b> Luis \(capataz\) 21 dic 09:12; Jorge \(capataz\) 21 dic 10:20<\/li>/);
  for (const h of ["Decisiones del día", "Avance por partida", "Atrasos y efecto en el hito", "Comentarios de planificación", "Avisos para mañana", "Fuentes citadas"]) assert.match(html, new RegExp(h));
});

test("the route answers 503 when the server does not hand it the day, JSON by default and HTML on request", async () => {
  const [, pattern, handler] = routes[0];
  assert.ok(pattern.test("/api/reporte/diario"));
  const sent = [];
  const send = (res, status, body) => sent.push([status, body]);
  await handler({}, {}, new URL("http://x/api/reporte/diario"), [], { send });
  assert.equal(sent[0][0], 503);

  const ctx = { send, obra, dia: () => ({ state, fuentes }), orquestador: { vigentes: () => vigentes } };
  await handler({}, {}, new URL("http://x/api/reporte/diario?decisiones=C01%3Aaceptado"), [], ctx);
  assert.equal(sent[1][0], 200);
  assert.equal(sent[1][1].decisiones.aceptadas, 1);

  const res = { head: null, body: "", writeHead(status, headers) { this.head = [status, headers]; }, end(b) { this.body = b; } };
  await handler({}, res, new URL("http://x/api/reporte/diario?formato=html"), [], ctx);
  assert.equal(res.head[0], 200);
  assert.match(res.head[1]["content-type"], /text\/html/);
  assert.match(res.body, /Reporte diario de obra/);
});
