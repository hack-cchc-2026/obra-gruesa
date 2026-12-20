import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { aObservaciones, diceDe, procesar } from "./video.mjs";
import { validarObservacion } from "./observacion.mjs";

process.env.LLM_MODE = "cache";
const obra = JSON.parse(await readFile(new URL("../../data/obra.json", import.meta.url), "utf8"));
const fuente = { id: "video-rx", recibido_at: "2026-12-21T13:00:00.000Z" };
const change = (c) => ({ kind: "partida", front_id: "F03", item_id: "P01", constraint_id: null, confidence: 0.8, observed_after: "Peldaños grises", after: { walkthrough_id: "rx", frame: "t004.jpg", frame_t: 6, box: [0, 0, 1, 1] }, ...c });

test("the example walkthrough r2 gives valid video observations from the cache, with frames as evidence", async () => {
  const published = [];
  const { fuente, observaciones, pasos } = await procesar({ ejemplo: true }, { obra, paso: (t) => published.push(t) });
  assert.equal(fuente.id, "video-r2");
  assert.ok(observaciones.length > 0);
  for (const o of observaciones) {
    assert.deepEqual(validarObservacion(o), [], `${o.id}: ${validarObservacion(o).join("; ")}`);
    assert.equal(o.agente, "video");
    assert.equal(o.evidencia.tipo, "cuadro");
  }
  assert.equal(new Set(observaciones.map((o) => o.id)).size, observaciones.length);
  const p01 = observaciones.find((o) => o.item_id === "P01");
  assert.equal(p01.dice, "terminado");
  assert.equal(p01.evidencia.ref, "r2/t019.jpg");
  assert.deepEqual(pasos.map((p) => p.texto), published);
});

test("a frame marked private by the reading never becomes the evidence of an observation", async () => {
  const ask = async ({ prompt }) => {
    const ts = [...prompt.matchAll(/- t = (\d+) s:/g)].map((m) => Number(m[1]));
    return {
      frames: ts.map((t) => ({ t, seen: "dormitorio", front_id: "F06", private: true })),
      observations: ts.map((t) => ({ frame_t: t, kind: "frente", front_id: "F06", item_id: null, constraint_id: null, state: "terminado", observed: "Cama y ropa", box: null, confidence: 0.9 })),
    };
  };
  const { observaciones } = await procesar({ ejemplo: true }, { obra, ask });
  const f06 = observaciones.find((o) => o.front_id === "F06" && !o.item_id);
  assert.equal(f06.evidencia.ref, null);
  assert.ok(!f06.texto.includes("Cama"));
  assert.ok(observaciones.every((o) => o.evidencia.ref === null));
});

test("each change maps to the dice of the common language", () => {
  assert.equal(diceDe(change({ from: "sin_empezar", to: "terminado", verdict: "avance" })), "terminado");
  assert.equal(diceDe(change({ from: "sin_empezar", to: "en_curso", verdict: "avance" })), "avance");
  assert.equal(diceDe(change({ from: "terminado", to: "en_curso", verdict: "retroceso" })), "retroceso");
  assert.equal(diceDe(change({ from: "en_curso", to: "en_curso", verdict: "sin_cambio" })), "sin_cambio");
  assert.equal(diceDe(change({ from: "no_visto", to: "sin_empezar", verdict: "no_visto" })), "no_iniciado");
  assert.equal(diceDe(change({ kind: "restriccion", from: "pendiente", to: "cumplida", verdict: "avance" })), "informa");
  assert.equal(diceDe(change({ from: "en_curso", to: "no_visto", verdict: "no_visto" })), null);
});

test("an unseen change gives no observation and a private frame drops its reference", () => {
  const changes = [
    change({ from: "sin_empezar", to: "terminado", verdict: "avance" }),
    change({ item_id: "P02", from: "sin_empezar", to: "no_visto", verdict: "no_visto", after: null }),
  ];
  const [open] = aObservaciones(changes, { fuente });
  assert.equal(aObservaciones(changes, { fuente }).length, 1);
  assert.equal(open.evidencia.ref, "rx/t004.jpg");
  assert.equal(open.avance_pct, 100);
  const [hidden] = aObservaciones(changes, { fuente, privateFrames: new Set(["t004.jpg"]) });
  assert.equal(hidden.evidencia.ref, null);
  assert.equal(hidden.evidencia.cita, null);
});
