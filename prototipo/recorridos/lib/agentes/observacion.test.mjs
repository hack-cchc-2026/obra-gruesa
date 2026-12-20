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

test("an observation without partida, frente or restricción is rejected", () => {
  const problems = validarObservacion({
    id: "obs-whatsapp-1", agente: "whatsapp", fuente_id: "f", dice: "avance", texto: "",
    evidencia: { tipo: "texto" }, confianza: 0.5, recibido_at: "2026-12-21T10:00:00Z", simulado: true,
  });
  assert.ok(problems.some((p) => p.includes("item_id")));
});
