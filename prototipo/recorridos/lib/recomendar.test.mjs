import assert from "node:assert/strict";
import { test } from "node:test";
import { planningComments, recommend } from "./recomendar.mjs";

const seen = (to, confidence = 0.7, verdict = "avance") => ({ id: "C1", kind: "partida", item_id: "P03", verdict, to, confidence });
const chat = (dice, extra = {}) => ({ fuente_id: "wsp-1", item_id: "P03", dice, avance_pct: null, media: null, confianza: 0.7, tipo: "whatsapp", titulo: "WhatsApp · Jorge (capataz)", ...extra });

test("WhatsApp that confirms the video recommends accepting", () => {
  const r = recommend(seen("terminado", 0.6), [chat("terminado", { avance_pct: 100 })]);
  assert.equal(r.opcion, "aceptar");
  assert.deepEqual(r.fuente_ids, ["wsp-1"]);
  assert.match(r.motivo, /WhatsApp de Jorge/);
});

test("WhatsApp that contradicts the video leaves the card por revisar", () => {
  assert.equal(recommend(seen("terminado", 0.9), [chat("avance", { avance_pct: 50 })]).opcion, "por_revisar");
  assert.equal(recommend(seen("en_curso", 0.9), [chat("sin_cambio")]).opcion, "por_revisar");
  assert.equal(recommend(seen("en_curso", 0.9, "sin_cambio"), [chat("terminado")]).opcion, "por_revisar");
});

test("a problem the video missed rejects with a photo and stays por revisar without one", () => {
  const withPhoto = recommend(seen("terminado", 0.9), [chat("retroceso", { media: "/api/fuentes/media/vidrio.svg", confianza: 0.85 })]);
  assert.equal(withPhoto.opcion, "rechazar");
  assert.match(withPhoto.motivo, /problema/);
  assert.equal(recommend(seen("terminado", 0.9), [chat("bloqueado")]).opcion, "por_revisar");
});

test("no progress on video and a blocked report agree", () => {
  assert.equal(recommend(seen("en_curso", 0.7, "sin_cambio"), [chat("bloqueado")]).opcion, "aceptar");
});

test("WhatsApp only: a clear photo accepts with medium confidence, vague text or audio does not", () => {
  const photo = recommend(null, [chat("terminado", { media: "/api/fuentes/media/canalizacion.svg", confianza: 0.75 })]);
  assert.equal(photo.opcion, "aceptar");
  assert.match(photo.motivo, /media/);
  assert.equal(recommend(null, [chat("avance", { confianza: 0.35 })]).opcion, "por_revisar");
  assert.equal(recommend({ verdict: "no_visto" }, [chat("avance", { formato: "audio", confianza: 0.25 })]).opcion, "por_revisar");
  assert.equal(recommend(null, [chat("terminado", { media: "x.svg" }), chat("sin_cambio", { fuente_id: "wsp-2" })]).opcion, "por_revisar");
});

test("one weak source is not enough", () => {
  assert.equal(recommend(seen("terminado", 0.6), []).opcion, "por_revisar");
  assert.equal(recommend(seen("terminado", 0.9), []).opcion, "aceptar");
  assert.equal(recommend(null, []).opcion, "por_revisar");
});

test("the planificación reports the four cases and nothing without a plan", () => {
  const plan = { items: [{ item_id: "P01", meta: "Terminar el retiro" }, { item_id: "P07", meta: "Soleras" }, { item_id: "P14", meta: "Limpiar acceso" }, { item_id: "P03", meta: "Segunda mano" }] };
  const changes = [
    { kind: "partida", item_id: "P01", verdict: "avance", to: "terminado" },
    { kind: "partida", item_id: "P14", verdict: "sin_cambio", to: "en_curso" },
    { kind: "partida", item_id: "P08", verdict: "avance", to: "en_curso" },
    { kind: "partida", item_id: "P03", verdict: "avance", to: "terminado" },
    { kind: "partida", item_id: "P06", verdict: "no_visto", to: "no_visto" },
    { kind: "restriccion", item_id: "P07", verdict: "avance", to: "cumplida" },
  ];
  const evidencias = [
    { item_id: "P03", dice: "sin_cambio" }, { item_id: "P09", dice: "avance", confianza: 0.25 },
    { item_id: "P11", dice: "retroceso", confianza: 0.85 }, { item_id: "P07", dice: "avance", confianza: 0.3 },
  ];
  const byItem = Object.fromEntries(planningComments(plan, [...changes, { kind: "partida", item_id: "P11", verdict: "avance", to: "terminado" }], evidencias).map((c) => [c.item_id, c.caso]));
  assert.deepEqual(byItem, { P01: "con_avance", P07: "sin_informacion", P14: "sin_avance", P03: "sin_avance", P08: "fuera_de_plan" });
  assert.deepEqual(planningComments(null, changes, evidencias), []);
});

test("the cases of the example sources get the expected recommendation", () => {
  const video = (item_id, to, confidence) => ({ id: `C-${item_id}`, kind: "partida", item_id, verdict: "avance", to, confidence });
  const ev = (item_id, dice, confianza, extra = {}) => ({ fuente_id: `f-${item_id}`, item_id, dice, avance_pct: null, media: null, confianza, tipo: "whatsapp", titulo: "WhatsApp · Capataz", ...extra });
  const cases = {
    P04: recommend(video("P04", "terminado", 0.6), [ev("P04", "terminado", 0.75, { avance_pct: 100 })]),
    P01: recommend(video("P01", "terminado", 0.9), [ev("P01", "terminado", 0.8, { media: "escalera.svg" }), ev("P01", "terminado", 0.6, { media: "escalera.svg", tipo: "foto" })]),
    P03: recommend(video("P03", "terminado", 0.7), [ev("P03", "avance", 0.7, { avance_pct: 50, formato: "audio" })]),
    P11: recommend(video("P11", "terminado", 0.55), [ev("P11", "retroceso", 0.85, { media: "pasarela-vidrio.svg" })]),
    P06: recommend({ kind: "partida", item_id: "P06", verdict: "no_visto" }, [ev("P06", "terminado", 0.75, { avance_pct: 100, media: "canalizacion.svg" })]),
    P05: recommend(null, [ev("P05", "avance", 0.35)]),
    P09: recommend(null, [ev("P09", "avance", 0.25, { formato: "audio" })]),
  };
  assert.deepEqual(Object.fromEntries(Object.entries(cases).map(([id, r]) => [id, r.opcion])), {
    P04: "aceptar", P01: "aceptar", P03: "por_revisar", P11: "rechazar", P06: "aceptar", P05: "por_revisar", P09: "por_revisar",
  });
});
