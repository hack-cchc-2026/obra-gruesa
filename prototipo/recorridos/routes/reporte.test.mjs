import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { forecast } from "../web/holguras.js";
import { effectivePlan } from "../web/plan-dia.js";
import { parseDecisiones, reporteDiario, reporteHtml, routes } from "./reporte.mjs";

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

test("rejecting the first-floor access reading clears its reported percentage and crew alert", () => {
  const draft = reporteDiario({ obra, state });
  const rejected = reporteDiario({ obra, state, decisiones: { C08: "rechazado" } });
  const cleaning = obra.items.find((i) => i.id === "P05").name;
  assert.match(draft.avisos.find((a) => a.partida === cleaning).motivo, /acceso del 1er piso/);
  assert.equal(draft.partidas.find((p) => p.id === "P14").informado, 100);
  const remaining = rejected.avisos.find((a) => a.partida === cleaning);
  assert.equal(remaining.estado, "Depende de otra partida");
  assert.doesNotMatch(remaining.motivo, /acceso del 1er piso/);
  assert.equal(remaining.para, null);
  const row = rejected.partidas.find((p) => p.id === "P14");
  assert.deepEqual([row.estado, row.visto, row.informado], ["Rechazado hoy", null, null]);
});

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

const itemOf = (id) => obra.items.find((i) => i.id === id);
const accepted = (decisiones, plan_aceptado = effectivePlan(plan_update, decisiones, [], itemOf, obra.today)) => ({
  ...state, aceptado: { accepted_at: "2026-12-21T21:30:00Z", accepted_by: "A01" }, plan_aceptado, decisiones,
});

test("after the OT accepts, the report uses the accepted plan while the page keeps the same decisions", () => {
  const day = accepted({ C01: "por_revisar", C05: "aceptado" });
  for (const decisiones of [{ C05: "aceptado", C01: "por_revisar" }, null]) {
    const d = reporteDiario({ obra, state: day, fuentes, vigentes, decisiones });
    assert.equal(d.estado.aceptado, true);
    assert.equal(d.estado.texto, "Programa aceptado por Camila Rojas a las 18:30");
    assert.deepEqual([d.decisiones.aceptadas, d.decisiones.rechazadas, d.decisiones.por_revisar], [1, 0, 1]);
    assert.equal(d.partidas.find((p) => p.id === "P01").estado, "Por revisar");
  }
});

test("a decision changed after accepting makes the sheet a draft with the page's decisions, not the old plan", () => {
  const d = reporteDiario({ obra, state: accepted({ C01: "aceptado", C05: "aceptado" }), fuentes, vigentes, decisiones: { C01: "rechazado", C05: "aceptado" } });
  assert.equal(d.estado.aceptado, false);
  assert.match(d.estado.texto, /cambió una decisión después de aceptar/);
  assert.equal(d.partidas.find((p) => p.id === "P01").estado, "Rechazado hoy");
  assert.deepEqual([d.decisiones.aceptadas, d.decisiones.rechazadas], [1, 1]);
});

const fuentesP05 = { id: "fuentes-P05", item_id: "P05", titulo: "Aseo final dormitorio 2", cambio: { de: "sin_empezar", a: "terminado" }, recomendacion: { opcion: "aceptar", fuente_ids: [] }, comentarios: [], razonamiento: "cache" };

test("the draft shows progress the OT accepted from the other sources only, as the page does", () => {
  const withReport = { ...vigentes, revisiones: [...vigentes.revisiones.filter((r) => r.id !== "fuentes-P06"), fuentesP05] };
  const d = reporteDiario({ obra, state, fuentes, vigentes: withReport, decisiones: { "fuentes-P05": "aceptado" } });
  const p05 = d.partidas.find((p) => p.id === "P05");
  assert.ok(p05, "the partida accepted from a WhatsApp is on the sheet");
  assert.equal(p05.por_fuentes, true);
  assert.equal(p05.visto, 100);
  const page = effectivePlan(plan_update, { "fuentes-P05": "aceptado" }, [{ id: "fuentes-P05", item_id: "P05", to: "terminado" }], itemOf, obra.today);
  assert.deepEqual(d.partidas.map((p) => p.id).sort(), forecast(obra, page).rows.filter((r) => r.update).map((r) => r.item.id).sort());
  const left = reporteDiario({ obra, state, fuentes, vigentes: withReport, decisiones: { "fuentes-P05": "por_revisar" } });
  assert.equal(left.partidas.find((p) => p.id === "P05").estado, "Por revisar");
});

test("removing the sources keeps the decisions accepted on their cards and the progress they set", () => {
  const decisiones = { "fuentes-P05": "aceptado", C05: "aceptado" };
  const plan_aceptado = effectivePlan(plan_update, decisiones, [{ id: "fuentes-P05", item_id: "P05", to: "terminado" }], itemOf, obra.today);
  const day = accepted(decisiones, plan_aceptado);
  // The sources were removed: the orchestrator no longer has the card fuentes-P05.
  const d = reporteDiario({ obra, state: day, fuentes, vigentes, decisiones });
  const row = d.decisiones.revisiones.find((r) => r.id === "fuentes-P05");
  assert.deepEqual([row.titulo, row.decision, row.sin_tarjeta], ["Aseo final dormitorio 2", "aceptado", true]);
  assert.equal(d.decisiones.aceptadas, 2);
  assert.equal(d.partidas.find((p) => p.id === "P05").por_fuentes, true);
  // Changing another decision reopens the acceptance and still keeps that outcome, as the page does.
  const reopened = reporteDiario({ obra, state: day, fuentes, vigentes, decisiones: { ...decisiones, C05: "rechazado" } });
  assert.equal(reopened.estado.aceptado, false);
  assert.equal(reopened.partidas.find((p) => p.id === "P05").por_fuentes, true);
  assert.match(reporteHtml(d, template), /<td>Aseo final dormitorio 2<\/td><td>Fuente quitada<\/td><td>Aceptado<\/td>/);
});

test("documents cited through an observation are cited sources, with how many times", () => {
  const conPlano = { ...vigentes, cruces: [{ texto: "El plano muestra el hall", observacion_ids: ["obs-plano-1", "obs-plano-2"] }] };
  const observaciones = [{ id: "obs-plano-1", fuente_id: "plano-a02" }, { id: "obs-plano-2", fuente_id: "plano-a02" }];
  const d = reporteDiario({ obra, state, fuentes, vigentes: conPlano, observaciones });
  const plano = d.fuentes.find((x) => x.titulo === "Plano de arquitectura · 2º piso (lámina A-02)");
  assert.ok(plano, "the plano is listed");
  assert.equal(plano.citas, 2);
  assert.match(reporteHtml(d, template), /<b>Plano de arquitectura<\/b> 2º piso \(lámina A-02\)[^<]*\(2 citas\)/);
});

test("percentages print only as finite numbers from 0 to 100", () => {
  const d = reporteDiario({ obra, state, fuentes, vigentes });
  d.partidas = [{ nombre: "X", planificado: 150, visto: -5, informado: Number.NaN, estado: "Sin sello" }, { nombre: "Y", planificado: "50", visto: 49.6, informado: null, estado: "Sin sello" }];
  const html = reporteHtml(d, template);
  assert.match(html, /<td>X<\/td><td>100 %<\/td><td>0 %<\/td><td>—<\/td>/);
  assert.match(html, /<td>Y<\/td><td>—<\/td><td>50 %<\/td><td>—<\/td>/);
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
  assert.doesNotMatch(html, /simulad|\bdemo\b|de prueba/i);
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
