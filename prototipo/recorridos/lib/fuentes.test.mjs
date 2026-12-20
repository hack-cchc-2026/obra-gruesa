import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { compareWalkthroughs } from "./comparar.mjs";
import { detectTipo, emptyFuentes, FuenteInvalida, loadEjemplo, withEjemplo, withUpload, withVideo } from "./fuentes.mjs";

const data = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const ejemplo = await loadEjemplo(fileURLToPath(new URL("../data/fixtures/fuentes/", import.meta.url)));
const obra = data("obra");
const NOW = new Date("2026-12-21T20:00:00Z");

const evidenceFor = (payload, item_id) => payload.evidencias.filter((e) => e.item_id === item_id);
const videoVerdict = (() => {
  const changes = compareWalkthroughs(data("lectura/front_states.r1"), data("lectura/front_states.r2"));
  return Object.fromEntries(changes.filter((c) => c.kind === "partida").map((c) => [c.item_id, c.verdict]));
})();

test("the example set covers every non-video type and every WhatsApp format, all simulated", () => {
  const tipos = new Set(ejemplo.fuentes.map((f) => f.tipo));
  assert.deepEqual([...tipos].sort(), ["foto", "gantt", "orden_compra", "planificacion", "plano", "whatsapp"]);
  const formatos = new Set(ejemplo.fuentes.filter((f) => f.tipo === "whatsapp").map((f) => f.formato));
  assert.deepEqual([...formatos].sort(), ["audio", "foto", "texto"]);
  assert.ok(ejemplo.fuentes.every((f) => f.simulado === true));
  assert.ok(ejemplo.fuentes.filter((f) => f.formato === "audio").every((f) => f.transcripcion));
});

test("every evidencia and planned task points at a real partida and a person of the obra", () => {
  const items = new Set(obra.items.map((i) => i.id));
  const actors = new Set(obra.actors.map((a) => a.id));
  for (const e of ejemplo.evidencias) assert.ok(items.has(e.item_id), e.id);
  for (const p of ejemplo.planificacion.items) assert.ok(items.has(p.item_id), p.item_id);
  for (const f of ejemplo.fuentes) assert.ok(actors.has(f.autor_id), f.id);
  assert.ok(ejemplo.evidencias.every((e) => e.confianza > 0 && e.confianza <= 1));
});

test("the WhatsApp cases sit on what the r2 walkthrough really reports", () => {
  const dice = (item) => evidenceFor(ejemplo, item).map((e) => e.dice);
  // Confirms the video.
  assert.equal(videoVerdict.P04, "avance");
  assert.deepEqual(dice("P04"), ["terminado"]);
  // Contradicts the video: seen finished, the chat says first coat only.
  assert.equal(videoVerdict.P03, "avance");
  assert.deepEqual(evidenceFor(ejemplo, "P03").map((e) => [e.dice, e.avance_pct]), [["avance", 50]]);
  // A problem the video could not see.
  assert.equal(videoVerdict.P11, "avance");
  assert.deepEqual(dice("P11"), ["retroceso"]);
  // WhatsApp only: the walkthrough never shows these partidas.
  for (const item of ["P06", "P05", "P09"]) assert.ok([undefined, "no_visto"].includes(videoVerdict[item]), item);
  assert.ok(evidenceFor(ejemplo, "P06")[0].media && evidenceFor(ejemplo, "P06")[0].confianza >= 0.6);
  assert.ok(evidenceFor(ejemplo, "P05")[0].confianza < 0.5 && !evidenceFor(ejemplo, "P05")[0].media);
  assert.ok(evidenceFor(ejemplo, "P09")[0].confianza < 0.5);
});

test("the day's plan produces the four planning cases against video and chat", () => {
  const planned = new Set(ejemplo.planificacion.items.map((p) => p.item_id));
  const advanced = (item) => videoVerdict[item] === "avance" || evidenceFor(ejemplo, item).some((e) => ["avance", "terminado"].includes(e.dice));
  const mentioned = (item) => (videoVerdict[item] && videoVerdict[item] !== "no_visto") || evidenceFor(ejemplo, item).length > 0;
  assert.ok(["P01", "P04", "P06"].every((i) => planned.has(i) && advanced(i)), "planned with progress");
  assert.ok(planned.has("P07") && !mentioned("P07"), "planned with no information");
  assert.ok(planned.has("P14") && videoVerdict.P14 === "sin_cambio" && !advanced("P14"), "planned, no progress");
  assert.ok(!planned.has("P08") && videoVerdict.P08 === "avance", "progress outside the plan");
});

test("loading the example twice keeps one copy and never adds a video", () => {
  const once = withEjemplo(emptyFuentes(), ejemplo);
  const twice = withEjemplo(once, ejemplo);
  assert.deepEqual(twice, once);
  assert.equal(once.fuentes.length, ejemplo.fuentes.length);
  assert.ok(!once.fuentes.some((f) => f.tipo === "video"));
  assert.equal(once.planificacion.fuente_id, "plan-2026-12-21");
});

test("a loaded walkthrough is listed as a real video source without evidencias", () => {
  const walkthrough = { id: "r2", file: "video-2.mp4", author_id: "A02" };
  const payload = withVideo(withVideo(withEjemplo(emptyFuentes(), ejemplo), walkthrough, NOW), walkthrough, NOW);
  const videos = payload.fuentes.filter((f) => f.tipo === "video");
  assert.equal(videos.length, 1);
  assert.equal(videos[0].simulado, false);
  assert.equal(payload.evidencias.length, ejemplo.evidencias.length);
});

test("detects the source type from the file name", () => {
  const cases = {
    "recorrido.MOV": "video", "gantt.xlsx": "gantt", "avance.csv": "gantt", "OC-0412.pdf": "orden_compra",
    "A-02-segundo-piso.pdf": "plano", "plano oficina.pdf": "plano", "IMG_2041.jpg": "foto",
    "Chat de WhatsApp con Terreno.zip": "whatsapp", "PTT-20261221.opus": "whatsapp",
    "planificacion-lunes.xlsx": "planificacion", "notas.docx": null,
  };
  for (const [nombre, tipo] of Object.entries(cases)) assert.equal(detectTipo(nombre), tipo, nombre);
});

test("an uploaded WhatsApp export brings the simulated chat and its evidencias", () => {
  const payload = withUpload(emptyFuentes(), { nombre: "Chat de WhatsApp.zip" }, { ejemplo, now: NOW });
  assert.ok(payload.fuentes.length > 0 && payload.fuentes.every((f) => f.tipo === "whatsapp" && f.archivo === "Chat de WhatsApp.zip"));
  const ids = new Set(payload.fuentes.map((f) => f.id));
  assert.equal(payload.evidencias.length, ejemplo.evidencias.filter((e) => ids.has(e.fuente_id)).length);
  assert.equal(payload.planificacion, null);
});

test("an uploaded plan sets the day's plan; a loose photo is listed without evidencias", () => {
  const withPlan = withUpload(emptyFuentes(), { tipo: "planificacion", nombre: "plan.xlsx" }, { ejemplo, now: NOW });
  assert.deepEqual(withPlan.planificacion, ejemplo.planificacion);
  assert.equal(withPlan.fuentes[0].recibido_at, NOW.toISOString());
  assert.match(withPlan.fuentes[0].titulo, /plan\.xlsx/);

  const withPhoto = withUpload(withPlan, { nombre: "IMG_2041.jpg" }, { ejemplo, now: NOW });
  const foto = withPhoto.fuentes.find((f) => f.tipo === "foto");
  assert.equal(foto.simulado, true);
  assert.equal(withPhoto.evidencias.length, withPlan.evidencias.length);
  assert.deepEqual(withPhoto.planificacion, ejemplo.planificacion);
});

test("rejects a video, an unknown type and a format that does not apply", () => {
  const opts = { ejemplo, now: NOW };
  assert.throws(() => withUpload(emptyFuentes(), { nombre: "hoy.mp4" }, opts), FuenteInvalida);
  assert.throws(() => withUpload(emptyFuentes(), { nombre: "notas.docx" }, opts), FuenteInvalida);
  assert.throws(() => withUpload(emptyFuentes(), { tipo: "plano", nombre: "a.pdf", formato: "audio" }, opts), FuenteInvalida);
});
