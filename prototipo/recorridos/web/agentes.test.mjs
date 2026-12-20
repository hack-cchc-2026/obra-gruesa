import assert from "node:assert/strict";
import { test } from "node:test";

import { agentesHtml, horaDe, orquestadorEstado, razonamientoHtml, registroHtml } from "./agentes.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const icon = (name) => `<svg data-icon="${name}"></svg>`;
const nombre = (tipo) => ({ whatsapp: "Agente WhatsApp", video: "Agente de video" })[tipo] ?? tipo;
const QUOTES = { "ev-1": { texto: "Se trizó un vidrio de la pasarela", de: "WhatsApp · Sofía (capataz)" } };
const citar = (ids) => ids.map((id) => QUOTES[id]);

test("the orchestrator works while deliveries are queued, then is ready once it has revisiones", () => {
  assert.equal(orquestadorEstado(null), "esperando");
  assert.equal(orquestadorEstado({ revisiones: [], pendientes: 0 }), "esperando");
  assert.equal(orquestadorEstado({ revisiones: [{ id: "C01" }], pendientes: 2 }), "trabajando");
  assert.equal(orquestadorEstado({ revisiones: [{ id: "C01" }], pendientes: 0 }), "listo");
});

test("an event's time is shown in Chile time, and a bad date shows nothing", () => {
  assert.equal(horaDe("2026-12-21T15:42:05Z"), "12:42:05");
  assert.equal(horaDe("no es fecha"), "");
});

test("each agent card shows its state, the last file it read and whether it uses the model", () => {
  const html = agentesHtml([
    { tipo: "whatsapp", nombre: "Agente WhatsApp", descripcion: "Lee el chat de la obra", estado: "listo", usa_modelo: false, simulado: true,
      historial: [{ titulo: "WhatsApp · Luis (capataz)" }, { titulo: "WhatsApp · Sofía (capataz)" }] },
    { tipo: "video", nombre: "Agente de video", estado: "trabajando", usa_modelo: true, historial: [] },
    { tipo: "plano", nombre: "Agente <planos>", estado: "desconocido", historial: [] },
  ], { revisiones: [{ id: "C01" }], razonamiento: "cache", pendientes: 0 }, { esc, icon });

  assert.match(html, /class="ag-card orq ok"/);
  assert.match(html, /1 revisión listas · respuesta del modelo guardada \(caché\)/);
  assert.match(html, /data-agente="whatsapp" aria-label="Agente WhatsApp: Listo"/);
  assert.match(html, /src="\/assets\/whatsapp\.svg" alt=""/);
  assert.match(html, /src="\/assets\/insite-icon\.svg" alt=""/);
  assert.match(html, /Último: WhatsApp · Luis \(capataz\)/);
  assert.match(html, /<ul class="ag-files"><li>WhatsApp · Sofía \(capataz\)<\/li><\/ul>/);
  assert.match(html, /aria-label="Agente de video: Trabajando"[\s\S]*Todavía no lee nada[\s\S]*Usa modelo/);
  assert.match(html, /Agente &lt;planos&gt;: Esperando/, "an unknown state shows as waiting and names are escaped");
  assert.doesNotMatch(html, /simulad|\bdemo\b|de prueba/i);
});

test("the live log shows agent steps and the orchestrator's steps with the observations they cite", () => {
  const html = registroHtml([
    { event: "agente.estado", data: { at: "2026-12-21T12:00:00Z", tipo: "whatsapp", estado: "trabajando" } },
    { event: "agente.paso", data: { at: "2026-12-21T12:00:01Z", tipo: "whatsapp", texto: "Leí 7 mensajes" } },
    { event: "orquestador.paso", data: { at: "2026-12-21T12:00:02Z", texto: "Cruzo la pasarela", observacion_ids: ["ev-1", "obs-plano-2"] } },
    { event: "otro.evento", data: { at: "2026-12-21T12:00:03Z" } },
  ], { esc, nombre, citar });

  assert.equal((html.match(/<li class="ag-row/g) ?? []).length, 3, "unknown events are left out");
  assert.match(html, /<time>09:00:00<\/time><b>Agente WhatsApp<\/b><p>Trabajando<\/p>/);
  assert.match(html, /<summary>Cita 2 observaciones<\/summary>/);
  assert.match(html, /<q>Se trizó un vidrio de la pasarela<\/q><small>WhatsApp · Sofía \(capataz\)<\/small>/);
  assert.match(html, /y 1 observación de documentos sin texto en pantalla/);
  assert.match(registroHtml([], { esc, nombre, citar }), /Todavía no hay pasos/);
});

test("the orchestrator's reasoning shows its conclusions, crosses and one line per revision, never raw model text", () => {
  const vigentes = {
    razonamiento: "cache", pendientes: 0,
    conclusiones: ["La pasarela tiene un vidrio trizado"],
    cruces: [{ texto: "Sofía avisó del vidrio y el video la ve limpia", observacion_ids: ["ev-1"] }],
    revisiones: [
      { id: "C09", titulo: "Retiro protección pasarela", razonamiento: "cache", recomendacion: { opcion: "rechazar", motivo: "Hay un vidrio trizado", observacion_ids: ["ev-1"] } },
      { id: "C01", titulo: "Madera <peldaños>", razonamiento: "reglas", recomendacion: { opcion: "por_revisar", motivo: "Poca confianza", observacion_ids: [] } },
    ],
    raw: "texto crudo del modelo",
  };
  const html = razonamientoHtml(vigentes, { esc, citar });
  assert.match(html, /<b>2 revisiones<\/b><span>0 aceptar<\/span><span>1 rechazar<\/span><span>1 por revisar<\/span>/);
  assert.match(html, /Conclusiones del día[\s\S]*La pasarela tiene un vidrio trizado/);
  assert.match(html, /Cruces entre fuentes[\s\S]*<q>Se trizó un vidrio de la pasarela<\/q>/);
  assert.match(html, /<span class="ag-op">Rechazar<\/span><span class="ag-src cache">Caché<\/span>/);
  assert.match(html, /Madera &lt;peldaños&gt;[\s\S]*<span class="ag-src reglas">Reglas<\/span>/);
  assert.doesNotMatch(html, /texto crudo del modelo/);
  assert.match(razonamientoHtml(null, { esc, citar }), /Cuando llegue la primera entrega/);
});
