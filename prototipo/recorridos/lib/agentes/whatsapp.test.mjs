import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validarObservacion } from "./observacion.mjs";
import { procesar } from "./whatsapp.mjs";

const obra = JSON.parse(await readFile(new URL("../../data/obra.json", import.meta.url), "utf8"));
const now = () => new Date("2026-12-21T20:00:00Z");

function ctx() {
  const publicados = [];
  return { publicados, ctx: { obra, ask: null, now, paso: (t) => publicados.push(t) } };
}

// FUENTES.md, "Casos del set de ejemplo": what the chat must keep for the orchestrator.
const CASOS = [
  { item: "P04", dice: "terminado", confianza: 0.75, evidencia: "texto", ref: null },
  { item: "P01", dice: "terminado", confianza: 0.8, evidencia: "foto", ref: "/api/fuentes/media/escalera.svg" },
  { item: "P03", dice: "avance", avance_pct: 50, confianza: 0.7, evidencia: "audio", ref: null, cita: /primera mano no más/ },
  { item: "P11", dice: "retroceso", confianza: 0.85, evidencia: "foto", ref: "/api/fuentes/media/pasarela-vidrio.svg" },
  { item: "P06", dice: "terminado", confianza: 0.75, evidencia: "foto", ref: "/api/fuentes/media/canalizacion-oficina7.svg" },
  { item: "P05", dice: "avance", avance_pct: null, confianza: 0.35, evidencia: "texto", ref: null },
  { item: "P09", dice: "avance", avance_pct: null, confianza: 0.25, evidencia: "audio", ref: null, cita: /no se entiende/ },
];

test("the example chat keeps the dice, confidence and evidence of each FUENTES.md case", async () => {
  const { observaciones } = await procesar({ nombre: "chat.txt", ejemplo: true }, ctx().ctx);
  for (const c of CASOS) {
    const o = observaciones.find((x) => x.item_id === c.item);
    assert.ok(o, `${c.item} sin observación`);
    assert.equal(o.dice, c.dice, c.item);
    assert.equal(o.confianza, c.confianza, c.item);
    assert.equal(o.evidencia.tipo, c.evidencia, c.item);
    assert.equal(o.evidencia.ref, c.ref, c.item);
    if ("avance_pct" in c) assert.equal(o.avance_pct, c.avance_pct, c.item);
    if (c.cita) assert.match(o.evidencia.cita, c.cita, c.item);
  }
});

test("every chat observation is valid and points at one of the returned messages", async () => {
  const { fuente, mensajes, observaciones } = await procesar({ nombre: "chat.txt", ejemplo: true }, ctx().ctx);
  assert.equal(fuente.tipo, "whatsapp");
  assert.equal(observaciones.length, 7);
  const ids = new Set(mensajes.map((m) => m.id));
  for (const o of observaciones) {
    assert.deepEqual(validarObservacion(o), [], `${o.id}: ${validarObservacion(o).join("; ")}`);
    assert.equal(o.agente, "whatsapp");
    assert.equal(o.simulado, true);
    assert.ok(ids.has(o.fuente_id), o.fuente_id);
  }
});

test("each message publishes a live step, and the audio step says it was transcribed", async () => {
  const { publicados, ctx: c } = ctx();
  const { pasos } = await procesar({ nombre: "chat.txt", ejemplo: true }, c);
  assert.deepEqual(pasos.map((p) => p.texto), publicados);
  assert.ok(publicados.includes("Recibí el audio de Marcela, transcribí, 1 observación sobre P03."), publicados.join("\n"));
  assert.ok(publicados.some((t) => t.startsWith("Recibí el mensaje de Andrés") && t.includes("sin partida")));
});

test("an uploaded chat reads its own messages and associates explicit reports", async () => {
  const contenido = "21/12/26, 15:42 - Marcela Díaz: P03 quedó al 35%.\nSegunda mano pendiente.\n[21/12/26, 16:10:00] Jorge Muñoz: P04 quedó terminado.";
  const { fuente, mensajes, observaciones } = await procesar({ nombre: "Chat obra.txt", contenido }, ctx().ctx);
  assert.equal(fuente.archivo, "Chat obra.txt");
  assert.equal(fuente.recibido_at, now().toISOString());
  assert.ok(mensajes.every((m) => m.archivo === "Chat obra.txt"));
  assert.equal(mensajes[0].autor_id, "A04");
  assert.equal(mensajes[1].autor_id, "A05");
  assert.equal(observaciones.length, 2);
  assert.deepEqual(observaciones.map((o) => [o.item_id, o.dice, o.avance_pct, o.simulado]), [
    ["P03", "bloqueado", 35, false], ["P04", "terminado", 100, false],
  ]);
  assert.match(observaciones[0].evidencia.cita, /Segunda mano pendiente/);
  for (const observation of observaciones) assert.deepEqual(validarObservacion(observation), []);
});

test("live reports round complete decimal percentages with either separator", async () => {
  for (const [percentage, expected] of [["37,5 %", 38], ["37.5%", 38], ["37,4%", 37], ["100.5%", null]]) {
    const texto = `La partida quedó al ${percentage}`;
    const { observaciones: [observation] } = await procesar({ texto, item_id: "P03" }, ctx().ctx);
    assert.equal(observation.avance_pct, expected, percentage);
    assert.equal(observation.dice, expected === null ? "informa" : "avance", percentage);
  }
});

test("negated and nearly finished reports never mark work as complete", async () => {
  const cases = [
    ["No está terminado", "avance", null],
    ["No terminamos", "bloqueado", null],
    ["Sin terminar", "bloqueado", null],
    ["Está casi listo", "avance", null],
    ["Casi terminado", "avance", null],
    ["Casi terminado, al 90%", "avance", 90],
    ["No llegamos al 100%", "bloqueado", null],
    ["Está terminado", "terminado", 100],
    ["Quedó al 100%", "terminado", 100],
  ];
  for (const [texto, dice, avance_pct] of cases) {
    const { observaciones: [observation] } = await procesar({ texto, item_id: "P03" }, ctx().ctx);
    assert.equal(observation.dice, dice, texto);
    assert.equal(observation.avance_pct, avance_pct, texto);
  }
});

test("an empty chat and an archive are rejected instead of producing example reports", async () => {
  await assert.rejects(procesar({ nombre: "chat.txt", contenido: " " }, ctx().ctx), /chat de texto válido/);
  await assert.rejects(procesar({ nombre: "chat.zip", contenido: "bytes" }, ctx().ctx), /\.txt/);
});
