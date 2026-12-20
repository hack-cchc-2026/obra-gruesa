import { test } from "node:test";
import assert from "node:assert/strict";
import { estimarHH, tarjaDelDia, findPartida } from "./hh.mjs";
import { buildSeed } from "../store/seed.mjs";

const seed = buildSeed();
const P03 = findPartida(seed, "P03");

test("the pintura audio gives 9 HH, matched by the tarja, with its sources and the programa", () => {
  const tarja = tarjaDelDia(seed, "P03", "2026-12-21");
  assert.deepEqual(tarja.presentes.map((w) => w.name), ["Marcela Díaz", "Nicolás Vera"]);
  const est = estimarHH({ partida_id: "P03", personas: 2, horas: 4.5, tarja, referencia: { partida: P03, simulado: true } });
  assert.equal(est.hh, 9);
  assert.deepEqual(est.rango, { min: 9, max: 9 });
  assert.equal(est.cruce, "coincide");
  assert.equal(est.tope, 16.8);
  assert.equal(est.programa_hh, 33.6);
  assert.deepEqual(est.fuentes.map((f) => f.tipo), ["declarado", "tarja", "ley", "programa"]);
  assert.ok(est.fuentes.find((f) => f.tipo === "ley").url.startsWith("https://dt.gob.cl/"));
  assert.ok(est.fuentes.find((f) => f.tipo === "programa").simulado);
});

test("without tarja or programa the rango is the declared point and supuestos say why", () => {
  const est = estimarHH({ partida_id: "P99", personas: 2, horas: 4.5 });
  assert.deepEqual(est.rango, { min: 9, max: 9 });
  assert.equal(est.cruce, "sin_tarja");
  assert.equal(est.presentes, null);
  assert.equal(est.tope, null);
  assert.equal(est.programa_hh, null);
  assert.deepEqual(est.fuentes.map((f) => f.tipo), ["declarado"]);
  assert.ok(est.supuestos.some((s) => s.includes("Sin tarja")));
  assert.ok(est.supuestos.some((s) => s.includes("Sin programa")));
});

test("when the capataz says more people than the tarja, the rango covers both", () => {
  const tarja = { fecha: "2026-12-21", presentes: [{ id: "T04", name: "Marcela Díaz" }, { id: "T05", name: "Nicolás Vera" }] };
  const est = estimarHH({ partida_id: "P03", personas: 3, horas: 4.5, tarja });
  assert.equal(est.hh, 13.5);
  assert.deepEqual(est.rango, { min: 9, max: 13.5 });
  assert.equal(est.cruce, "difiere");
  assert.equal(est.presentes, 2);
  assert.ok(est.supuestos.some((s) => s.includes("3 personas") && s.includes("2 presentes")));
});

test("a tarja with 0 presentes is a mismatch, not a missing tarja", () => {
  const est = estimarHH({ partida_id: "P03", personas: 2, horas: 4.5, tarja: { fecha: "2026-12-21", presentes: [] } });
  assert.deepEqual(est.rango, { min: 0, max: 9 });
  assert.equal(est.cruce, "difiere");
  assert.equal(est.presentes, 0);
  assert.ok(!est.supuestos.some((s) => s.includes("horas extra")), "nobody present is not overtime");
});

test("HH above the jornada of the presentes are flagged, not capped", () => {
  const tarja = { fecha: "2026-12-21", presentes: [{ id: "T04", name: "Marcela Díaz" }] };
  const est = estimarHH({ partida_id: "P03", personas: 1, horas: 10, tarja });
  assert.equal(est.hh, 10);
  assert.equal(est.tope, 8.4);
  assert.ok(est.supuestos.some((s) => s.includes("horas extra")));
});

test("zero or missing hours are an error, not 0 HH", () => {
  assert.throws(() => estimarHH({ partida_id: "P03", personas: 2, horas: 0 }));
  assert.throws(() => estimarHH({ partida_id: "P03", personas: undefined, horas: 4 }));
});
