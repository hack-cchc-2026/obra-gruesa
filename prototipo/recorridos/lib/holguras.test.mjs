import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { forecast, scheduleHtml } from "../web/holguras.js";
import { cardSources, sourceLines, sourceContent } from "../web/fuentes-panel.js";

const load = path => JSON.parse(readFileSync(new URL(`../data/${path}.json`, import.meta.url)));
const obra = load("obra");
const sources = load("fixtures/fuentes/ejemplo");
const late = { id: "P06", seen_progress: 0, mark: "no_cumplido" };
const plan = (...items) => ({ items, unplanned: [] });
const get = (result, id) => result.rows.find(r => r.item.id === id);

test("a delay can exhaust local slack while the reception stays on schedule", () => {
  const result = forecast(obra, plan(late));
  assert.equal(get(result, "P06").critical, true);
  assert.equal(get(result, "P07").shift, 5);
  assert.equal(get(result, "P10").shift, 1);
  assert.equal(result.milestone.margin, 1);
  assert.equal(result.milestone.projected, "2027-01-07");
});

test("P06 propagates past two gaps to the reception, independent of row order", () => {
  const delayed = { ...obra, today: "2026-12-29", items: obra.items.toReversed() };
  const result = forecast(delayed, plan(late));
  assert.equal(get(result, "P06").delay, 13);
  assert.equal(get(result, "P07").shift, 13);
  assert.equal(get(result, "P10").shift, 9);
  assert.equal(result.milestone.shift, 2);
  assert.equal(result.milestone.projected, "2027-01-09");
  const { chart } = scheduleHtml(delayed, plan(late), { esc: String });
  assert.match(chart, /Se atrasa 2 días · nueva fecha 09-01/);
  const exact = forecast({ ...delayed, today: "2026-12-27" }, plan(late));
  assert.equal(exact.milestone.margin, 0);
  assert.equal(exact.milestone.shift, 0);
});

test("P06 stays unknown until accepted and a later observed start supersedes a prediction", () => {
  for (const state of [{ mark: "sin_evidencia" }, { rejected: true }, { por_revisar: true }]) {
    const result = forecast(obra, plan({ id: "P06", seen_progress: 100, ...state }));
    assert.equal(get(result, "P06").actual, null);
    assert.equal(get(result, "P06").group, "por_revisar");
    assert.equal(get(result, "P07").shift, 0);
  }
  const accepted = forecast(obra, plan({ id: "P06", mark: "cumplido", seen_progress: 100, report_id: "fuentes-P06" }));
  assert.equal(get(accepted, "P06").actual, 100);
  assert.equal(get(accepted, "P06").group, "cumplido");
  const started = forecast(obra, plan(late, { id: "P07", seen_progress: 50, mark: "adelantado" }));
  assert.equal(get(started, "P07").shift, 0);
});

test("three counters and four sections leave unstamped future work below the groups", () => {
  const proposal = load("fixtures/plan_update");
  const result = forecast(obra, proposal);
  assert.equal(get(result, "P03").planned, 50);
  assert.equal(get(result, "P05").shift, 2);
  assert.equal(get(result, "P05").group, null);
  assert.deepEqual(result.groups.cumplido.map(r => r.item.id), ["P01", "P03", "P04", "P11"]);
  const { chart, kpis } = scheduleHtml(obra, proposal, { esc: String, extraName: u => u.observed });
  assert.equal(kpis.match(/schedule-count/g).length, 3);
  assert.doesNotMatch(kpis, /class="schedule-count cumplido"/);
  assert.equal(chart.match(/<section>/g).length, 4);
  assert.ok(chart.indexOf('data-task="P05"') > chart.lastIndexOf("</section>"));
});

test("the panel keeps the original audio transcript, related documents and video frame", () => {
  const list = (itemId, front_id) => cardSources({
    itemId, change: { front_id }, sources, obra, frame: "/frame.jpg", time: "00:01",
    evidence: sources.evidencias.filter(e => e.item_id === itemId)
  });
  const hall = list("P03", "F05");
  assert.ok(hall.some(f => f.formato === "audio" && f.transcripcion));
  assert.ok(hall.some(f => f.tipo === "plano" && f.resumen));
  assert.equal(hall[0].media, "/frame.jpg");
  const stairs = list("P01", "F03");
  assert.ok(stairs.some(f => f.tipo === "orden_compra" && f.resumen));
  assert.ok(stairs.some(f => f.formato === "foto" && f.media));
  assert.equal(stairs.filter(f => f.tipo === "gantt").length, 1);
  const html = sourceLines(stairs, { esc: String, icon: () => "" }).join("");
  assert.equal(html.match(/aria-haspopup="dialog"/g).length, stairs.length);
});

test("long sources show only the card's partida: its Gantt row and its task in today's plan", () => {
  const office = cardSources({
    itemId: "P07", change: { front_id: "F09" }, sources, obra, evidence: [],
  });
  const gantt = office.find(f => f.tipo === "gantt");
  const row = sourceContent(gantt, { obra, esc: String });
  assert.match(row, /Tabiquería oficina 7/);
  assert.match(row, /Canalización eléctrica oficina 7/, "names its predecessor");
  assert.match(row, /Avance informado/);
  assert.doesNotMatch(row, /Aseo final dormitorio 2|Recepción final|schedule/);

  const stairs = cardSources({ itemId: "P01", change: { front_id: "F03" }, sources, obra, evidence: [] });
  const planning = stairs.find(f => f.tipo === "planificacion");
  assert.deepEqual(planning.planning.map(p => p.item_id), ["P01"]);
  const text = sourceContent(planning, { obra, esc: String });
  assert.equal(text.match(/<dt>Tarea de hoy<\/dt>/g).length, 1);
  assert.doesNotMatch(text, /6 tareas planificadas/);
});
