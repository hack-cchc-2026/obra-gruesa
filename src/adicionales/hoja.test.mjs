import { test } from "node:test";
import assert from "node:assert/strict";
import { hojaRespaldo } from "./hoja.mjs";

const FECHA = "2026-12-21";
const adicional = { respaldo: "07", partida_id: "P03", personas: 2, horas: 4.5, evidencia: [] };

function state(days) {
  return {
    meta: { date: FECHA, obra: { name: "Obra de prueba" } },
    messages: [], actors: [], fronts: [],
    program_items: [{ id: "P03", name: "Pintura hall", foreman_id: "F1" }],
    workers: Object.entries(days).map(([name, d], i) => ({ id: `T${i}`, name, foreman_id: "F1", days: { [FECHA]: d } })),
  };
}

const visible = (html) => html.replace(/<style>[\s\S]*?<\/style>/, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("without a tarja of the day the hoja says there is nothing to cross-check, never that they agree", () => {
  const text = visible(hojaRespaldo(adicional, state({})));
  assert.match(text, /2 personas, según el capataz\. No hay tarja del día para nombrarlas\./);
  assert.match(text, /No hay tarja del día para cruzar, así que las 9 HH salen solo de lo que dijo el capataz\./);
  assert.doesNotMatch(text, /coinciden|dicen lo mismo/);
});

test("a tarja with 0 presentes is a mismatch with a 0 to 9 HH rango, not a missing tarja", () => {
  const text = visible(hojaRespaldo(adicional, state({ "Marcela Díaz": "A", "Nicolás Vera": "A" })));
  assert.match(text, /La tarja de ese día no marca presentes en la cuadrilla\./);
  assert.match(text, /Entre 0 y 9 HH, porque el capataz dijo 2 personas y la tarja marca 0 presentes\./);
  assert.doesNotMatch(text, /No hay tarja|sin tarja|dicen lo mismo/i);
});

test("when the tarja presentes match the declared personas the hoja names them and says they agree", () => {
  const text = visible(hojaRespaldo(adicional, state({ "Marcela Díaz": "P", "Nicolás Vera": "P" })));
  assert.match(text, /Marcela Díaz, Nicolás Vera\. Presentes en la tarja de ese día\./);
  assert.match(text, /Sin rango: el audio y la tarja dicen lo mismo, 9 HH\./);
  assert.doesNotMatch(text, /No hay tarja/);
});

test("a tarja with other nonzero presentes gives the rango and both figures", () => {
  const text = visible(hojaRespaldo(adicional, state({ "Marcela Díaz": "P", "Nicolás Vera": "A" })));
  assert.match(text, /Marcela Díaz\. Presentes en la tarja de ese día\./);
  assert.match(text, /Entre 4,5 y 9 HH, porque el capataz dijo 2 personas y la tarja marca 1 presente\./);
});
