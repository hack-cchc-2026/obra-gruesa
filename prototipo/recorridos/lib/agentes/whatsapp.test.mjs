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

test("an uploaded chat is read as the example and keeps the message times", async () => {
  const { fuente, mensajes, observaciones } = await procesar({ nombre: "Chat obra.txt", contenido: "x" }, ctx().ctx);
  assert.equal(fuente.archivo, "Chat obra.txt");
  assert.equal(fuente.recibido_at, now().toISOString());
  assert.ok(mensajes.every((m) => m.archivo === "Chat obra.txt"));
  assert.equal(observaciones.find((o) => o.item_id === "P03").recibido_at, "2026-12-21T13:42:00Z");
});
