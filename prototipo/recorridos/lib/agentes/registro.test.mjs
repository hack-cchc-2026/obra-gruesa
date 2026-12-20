import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { TIPOS } from "../fuentes.mjs";
import { cargarRegistro } from "./registro.mjs";
import { validarObservacion } from "./observacion.mjs";
import { fuentesDe } from "../orquestador.mjs";

const ejemplo = JSON.parse(await readFile(new URL("../../data/fixtures/fuentes/ejemplo.json", import.meta.url), "utf8"));
const ctx = { now: () => new Date("2026-12-21T15:00:00Z"), paso: () => {} };

test("every source type has an agent, and the example's observations are valid", async () => {
  const registro = await cargarRegistro({ ejemplo });
  assert.deepEqual(TIPOS.filter((t) => !registro.porTipo(t)), []);
  const result = await registro.porTipo("whatsapp").procesar({ nombre: "ejemplo", ejemplo: true }, ctx);
  const { observaciones } = result;
  const read = new Set(fuentesDe(result).map((f) => f.id));
  assert.ok(ejemplo.fuentes.filter((f) => f.tipo === "whatsapp").every((f) => read.has(f.id)));
  assert.ok(observaciones.length > 0);
  for (const o of observaciones) assert.deepEqual(validarObservacion(o), [], o.id);
  assert.equal(registro.porArchivo("planificacion-lunes.xlsx").agente.tipo, "planificacion");
  assert.equal(registro.porArchivo("chat.zip").agente.tipo, "whatsapp");
});

test("an agent module in lib/agentes replaces the factory agent of its type", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "registro-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(path.join(dir, "whatsapp.mjs"), `export const agente = { tipo: "whatsapp", nombre: "Agente WhatsApp real", acepta: [".txt"] };
export async function procesar() { return { fuente: null, observaciones: [], pasos: [] }; }`);
  await writeFile(path.join(dir, "simulado.mjs"), "export const ayuda = () => 1;");
  const registro = await cargarRegistro({ ejemplo, dir });
  assert.equal(registro.porTipo("whatsapp").agente.nombre, "Agente WhatsApp real");
  assert.equal(registro.agentes().filter((m) => m.agente.tipo === "whatsapp").length, 1);
});

test("a module in lib/agentes without procesar stops the start with its name", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "registro-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(path.join(dir, "roto.mjs"), `export const agente = { tipo: "roto", nombre: "Roto" };`);
  await assert.rejects(cargarRegistro({ ejemplo, dir }), /roto\.mjs: falta procesar/);
});
