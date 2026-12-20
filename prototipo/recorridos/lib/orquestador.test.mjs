import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { LlmUnavailable } from "./llm.mjs";
import { loadModules, runPipeline } from "./pipeline.mjs";
import { recommend } from "./recomendar.mjs";
import { cargarRegistro } from "./agentes/registro.mjs";
import { validarObservacion } from "./agentes/observacion.mjs";
import { createOrquestador, observacionesDeVideo } from "./orquestador.mjs";

const json = async (p) => JSON.parse(await readFile(new URL(p, import.meta.url), "utf8"));
const obra = await json("../data/obra.json");
const ejemplo = await json("../data/fixtures/fuentes/ejemplo.json");
const r2 = await json("../data/recorridos/r2/meta.json");
const { modules, sources } = await loadModules();
const run = await runPipeline({
  walkthrough: { ...r2 }, framesDir: new URL("../data/recorridos/r2/frames", import.meta.url).pathname,
  obra, emit: () => {}, paceMs: 0, modules, sources,
});
const registro = await cargarRegistro({ ejemplo });
const noModel = async () => { throw new LlmUnavailable("sin modelo en la prueba"); };
const silent = { orquestador: () => {} };

// The deliveries of the demo: every example source, then the walkthrough.
async function demo(ask) {
  const orq = createOrquestador({ obra, ask, eventos: silent, emit: () => {}, contexto: () => ({ planItems: run.plan_update.items }) });
  for (const tipo of ["whatsapp", "foto", "orden_compra", "plano", "gantt", "planificacion"]) {
    const r = await registro.porTipo(tipo).procesar({ nombre: "ejemplo", ejemplo: true }, { now: () => new Date(), paso: () => {} });
    await orq.onEntrega({ agente: tipo, ...r });
  }
  const walkthrough = { ...r2, id: "r2" };
  const fuente = { id: "video-r2", tipo: "video", titulo: "Recorrido en video", simulado: false };
  await orq.onEntrega({ agente: "video", fuente, observaciones: observacionesDeVideo(run.changes, walkthrough), cambios: run.changes });
  return orq;
}

test("every observation of the walkthrough is valid and never cites a bedroom frame", () => {
  const obs = observacionesDeVideo(run.changes, r2);
  assert.ok(obs.length > 0);
  for (const o of obs) assert.deepEqual(validarObservacion(o), [], o.id);
  assert.ok(!obs.some((o) => ["F06", "F07", "F08"].includes(o.front_id)));
});

test("without a model the 11 cards of the example get the same recommendation as today's rules", async () => {
  const orq = await demo(noModel);
  const { revisiones, razonamiento } = orq.vigentes();
  assert.equal(razonamiento, "reglas");
  assert.deepEqual(revisiones.map((r) => r.id).sort(), ["C01", "C02", "C03", "C05", "C06", "C09", "C10", "C11", "fuentes-P05", "fuentes-P06", "fuentes-P09"]);

  const fuente = new Map(ejemplo.fuentes.map((f) => [f.id, f]));
  const today = ejemplo.evidencias.map((e) => {
    const f = fuente.get(e.fuente_id);
    return { ...e, tipo: f.tipo, formato: f.formato, titulo: f.titulo };
  });
  const known = new Set(orq.observaciones().map((o) => o.id));
  for (const r of revisiones) {
    const change = run.changes.find((c) => c.id === r.change_id) ?? null;
    const evs = r.constraint_id || !r.item_id ? [] : today.filter((e) => e.item_id === r.item_id);
    const expected = recommend(change, evs);
    assert.equal(r.razonamiento, "reglas");
    assert.equal(r.recomendacion.opcion, expected.opcion, r.id);
    assert.equal(r.recomendacion.motivo, expected.motivo, r.id);
    assert.deepEqual(r.recomendacion.fuente_ids, expected.fuente_ids, r.id);
    assert.ok(r.recomendacion.observacion_ids.every((id) => known.has(id)), r.id);
  }
});

test("a model answer that cites an unknown observation falls back to the rules for that card only", async () => {
  const answer = (input) => {
    const [first, second] = input.tarjetas;
    return {
      revisiones: [
        { id: first.id, item_id: first.partida?.id ?? null, titulo: first.titulo, cambio: null, recomendacion: { opcion: "por_revisar", motivo: "Falta verlo en obra.", observacion_ids: [first.observaciones[0].id] }, comentarios: [] },
        { id: second.id, item_id: second.partida?.id ?? null, titulo: second.titulo, cambio: null, recomendacion: { opcion: "aceptar", motivo: "Inventado.", observacion_ids: ["obs-whatsapp-no-existe"] }, comentarios: [] },
        { id: "C99", item_id: "P99", titulo: "x", cambio: null, recomendacion: { opcion: "aceptar", motivo: "x", observacion_ids: [first.observaciones[0].id] }, comentarios: [] },
      ],
      cruces: [{ texto: "Cruce inventado.", observacion_ids: [first.observaciones[0].id, "obs-video-no-existe"] }],
      conclusiones: ["Un día con avance."],
    };
  };
  let last;
  const orq = await demo(async ({ prompt }) => (last = JSON.parse(prompt), answer(last)));
  const { revisiones, cruces } = orq.vigentes();
  const [first, second] = last.tarjetas;
  const byId = new Map(revisiones.map((r) => [r.id, r]));
  assert.equal(byId.get(first.id).razonamiento, "modelo");
  assert.equal(byId.get(first.id).recomendacion.motivo, "Falta verlo en obra.");
  assert.equal(byId.get(second.id).razonamiento, "reglas");
  assert.ok(!byId.has("C99"));
  assert.deepEqual(cruces, []);
});

test("a new report only sends the cards it touches to the model", async () => {
  const orq = await demo(noModel);
  const seen = [];
  const ask = async ({ prompt }) => { seen.push(JSON.parse(prompt).tarjetas.map((t) => t.id)); throw new LlmUnavailable("x"); };
  const again = createOrquestador({ obra, ask, eventos: silent, emit: () => {}, contexto: () => ({ planItems: run.plan_update.items }) });
  const all = orq.observaciones();
  await again.onEntrega({ agente: "video", observaciones: all.filter((o) => o.agente === "video"), cambios: run.changes });
  await again.onEntrega({ agente: "whatsapp", observaciones: all.filter((o) => o.agente !== "video") });
  seen.length = 0;
  const marcela = all.find((o) => o.item_id === "P03" && o.agente === "whatsapp");
  await again.onEntrega({ agente: "whatsapp", observaciones: [{ ...marcela, id: "obs-whatsapp-nueva", texto: "Segunda mano lista." }] });
  assert.deepEqual(seen, [["C11"]]);
});
