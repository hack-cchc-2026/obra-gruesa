import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validarObservacion, desdeEvidencia } from "./observacion.mjs";

const ejemplo = JSON.parse(await readFile(new URL("../../data/fixtures/fuentes/ejemplo.json", import.meta.url), "utf8"));

test("every evidencia of the example translates into a valid observation", () => {
  const fuentes = new Map(ejemplo.fuentes.map((f) => [f.id, f]));
  assert.ok(ejemplo.evidencias.length > 0);
  for (const e of ejemplo.evidencias) {
    const o = desdeEvidencia(e, fuentes.get(e.fuente_id));
    assert.deepEqual(validarObservacion(o), [], `${e.id}: ${validarObservacion(o).join("; ")}`);
  }
});

test("a photo evidencia keeps its media as the observation's evidence", () => {
  const e = ejemplo.evidencias.find((x) => x.media);
  const o = desdeEvidencia(e, ejemplo.fuentes.find((f) => f.id === e.fuente_id));
  assert.equal(o.evidencia.tipo, "foto");
  assert.equal(o.evidencia.ref, e.media);
});

const valida = () => ({
  id: "obs-whatsapp-1", agente: "whatsapp", fuente_id: "f", item_id: "P03", dice: "avance", texto: "",
  evidencia: { tipo: "texto" }, confianza: 0.5, recibido_at: "2026-12-21T10:00:00Z", simulado: true,
});

test("a valid observation has no problems", () => {
  assert.deepEqual(validarObservacion(valida()), []);
});

test("item_id, front_id and constraint_id must be non-empty strings or null", () => {
  for (const campo of ["item_id", "front_id", "constraint_id"]) {
    for (const malo of [[], {}, 3, "", "   ", "\t", true]) {
      const o = { ...valida(), item_id: "P03", [campo]: malo };
      assert.ok(validarObservacion(o).some((p) => p.includes(campo)), `${campo}=${JSON.stringify(malo)} pasó`);
    }
  }
});

test("id and fuente_id cannot be only spaces", () => {
  assert.ok(validarObservacion({ ...valida(), fuente_id: "   " }).some((p) => p.includes("fuente_id")));
  assert.ok(validarObservacion({ ...valida(), id: "obs-whatsapp-   " }).some((p) => p.includes("id ")));
});

test("recibido_at must be a real ISO date with its zone", () => {
  for (const mala of ["2026-02-30T10:00:00Z", "2026-12-21T25:00:00Z", "2026-12-21T10:00:00", "2026-12-21", "21/12/2026 10:00", "2026-13-01T10:00:00Z", "2026-12-20T12:00:00+99:99", "2026-12-20T12:00:00-03:60", "2026-12-20T12:00:00+24:00"]) {
    assert.ok(validarObservacion({ ...valida(), recibido_at: mala }).some((p) => p.includes("recibido_at")), `${mala} pasó`);
  }
  for (const buena of ["2026-12-21T10:00:00Z", "2026-12-21T10:00:00.250Z", "2026-12-21T07:00:00-03:00", "2026-12-21T23:30:00+14:00", "2026-12-21T05:30:00+05:30"]) {
    assert.deepEqual(validarObservacion({ ...valida(), recibido_at: buena }), [], buena);
  }
});

test("an observation without partida, frente or restricción is rejected", () => {
  const problems = validarObservacion({
    id: "obs-whatsapp-1", agente: "whatsapp", fuente_id: "f", dice: "avance", texto: "",
    evidencia: { tipo: "texto" }, confianza: 0.5, recibido_at: "2026-12-21T10:00:00Z", simulado: true,
  });
  assert.ok(problems.some((p) => p.includes("item_id")));
});
