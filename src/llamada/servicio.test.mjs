// The llamadas service on the Clorinda scene, without HTTP: every client tool must change the
// state exactly like the app's own buttons, and nothing outside acciones_permitidas may run.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "../store/store.mjs";
import { buildSeed } from "../store/seed.mjs";
import { runAudit } from "../server/routes/manana.mjs";
import { EJEMPLOS } from "./ejemplos.mjs";
import { CONFIG } from "./agente.mjs";
import { ACTIONS, CallError, answerIncoming, dispatch, e164, endWebCall, llamar, resumePhoneCalls } from "./servicio.mjs";

process.env.LLM_MODE = "cache";
let store;

beforeEach(() => {
  delete process.env.ELEVENLABS_API_KEY;
  delete process.env.ELEVENLABS_PHONE_NUMBER_ID;
  store = createStore({ persist: false });
  store.replace(buildSeed());
});

const call = async (ejemplo) => llamar(await EJEMPLOS[ejemplo].build(store), store);
function answer(id) {
  assert.equal(store.get("llamadas", id).status, "sonando");
  store.update("llamadas", id, { status: "en_curso" });
}
const rejects = (p, status) => assert.rejects(p, (err) => err instanceof CallError && err.status === status);

test("llamar returns the contract shape and states the oficina 7 card from the state", async () => {
  const r = await call("incidencia");
  assert.deepEqual(Object.keys(r).sort(), ["llamada_id", "simulado", "transporte"]);
  assert.equal(r.transporte, "webrtc");
  assert.equal(r.simulado, true);
  const c = store.get("llamadas", r.llamada_id);
  assert.equal(c.to_id, "A02");
  assert.equal(c.status, "sonando");
  assert.match(c.opening, /canalización pendiente/);
  assert.match(c.opening, /cajas de derivación/);
  assert.match(c.variables.acciones, /confirmar_accion\(finding_id="C-P07"\)/);
});

test("mover_partida (the card's recommended option) moves it to 14:00, closes it and tells Jorge and Pedro", async () => {
  // The audit's P07 card carries no move option; add one so the dispatcher path is exercised.
  await runAudit(store);
  const p07 = store.snapshot().findings.find((f) => f.item_id === "P07");
  store.update("findings", p07.id, {
    options: [
      { text: "Mover tabiquería oficina 7 a las 14:00", pro: "la canalización se termina en la mañana", contra: "se mueve el cierre de segunda cara", recommended: true },
      ...p07.options.map((o) => ({ ...o, recommended: false })),
    ],
  });
  const { llamada_id } = await call("incidencia");
  answer(llamada_id);
  const c = store.get("llamadas", llamada_id);
  assert.equal(c.botones.si.tool, "mover_partida");
  assert.match(c.opening, /¿Lo muevo y les aviso\?$/);
  const id = c.contexto.finding_id;
  await rejects(dispatch(llamada_id, "mover_partida", { finding_id: id, nueva_hora: "10:00" }, store), 403);

  const r = await dispatch(llamada_id, "mover_partida", { finding_id: id, nueva_hora: "14:00" }, store);
  assert.match(r.result, /14:00/);
  const card = store.get("findings", id);
  assert.equal(card.state, "resuelta");
  assert.equal(card.moved.nueva_hora, "14:00");
  assert.match(card.history.at(-1).text, /aprobado por el jefe de obra/);
  const to = (actor) => store.all("messages").filter((m) => m.chat_id === actor && m.finding_id === id);
  assert.equal(to("A05").length, 1);
  assert.equal(to("A06").length, 1);
  assert.match(to("A06")[0].text, /14:00/);
  await rejects(dispatch(llamada_id, "confirmar_accion", { finding_id: id }, store), 409);
});

test("confirmar_accion sends the card's WhatsApp, the same path as POST /api/findings/:id/action", async () => {
  const { llamada_id } = await call("incidencia");
  answer(llamada_id);
  const card = store.get("findings", store.get("llamadas", llamada_id).contexto.finding_id);
  const r = await dispatch(llamada_id, "confirmar_accion", { finding_id: card.id }, store);
  assert.match(r.result, /WhatsApp a Jorge/);
  assert.equal(store.get("findings", card.id).state, "whatsapp_enviado");
  const sent = store.all("messages").filter((m) => m.chat_id === card.action.to_id);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].text, card.action.text);
  const logged = store.get("llamadas", llamada_id);
  assert.equal(logged.decisiones.length, 1);
  assert.equal(logged.outcome.estado, "confirmado");
  await rejects(dispatch(llamada_id, "confirmar_accion", { finding_id: card.id }, store), 409);
});

test("descartar closes the card with the note and sends nothing", async () => {
  const { llamada_id } = await call("incidencia");
  answer(llamada_id);
  const id = store.get("llamadas", llamada_id).contexto.finding_id;
  await rejects(dispatch(llamada_id, "descartar", { finding_id: id }, store), 400);
  await dispatch(llamada_id, "descartar", { finding_id: id, nota: "Ya hablé con Jorge" }, store);
  const card = store.get("findings", id);
  assert.equal(card.state, "descartada");
  assert.equal(card.decision.note, "Ya hablé con Jorge");
  assert.equal(card.decision.by, "A02");
  assert.equal(store.all("messages").filter((m) => m.chat_id === card.action.to_id).length, 0);
});

test("registrar_adicional stores exactly one adicional of 9 HH with respaldo 07 in the shared shape", async () => {
  const { llamada_id } = await call("adicional");
  answer(llamada_id);
  assert.match(store.get("llamadas", llamada_id).opening, /9 horas hombre/);
  await dispatch(llamada_id, "registrar_adicional", { message_id: "M16" }, store);
  const rows = store.all("adicionales");
  assert.equal(rows.length, 1);
  assert.deepEqual(Object.keys(rows[0]).sort(),
    ["aprobado_at", "aprobado_por", "evidencia", "hh", "horas", "id", "partida_id", "personas", "respaldo"]);
  assert.deepEqual([rows[0].personas, rows[0].horas, rows[0].hh, rows[0].respaldo, rows[0].partida_id], [2, 4.5, 9, "07", "P03"]);
  assert.deepEqual(rows[0].evidencia.map((e) => e.kind), ["audio", "mensaje", "tarja"]);
  assert.equal(store.meta().next_respaldo, 8);

  endWebCall(store, store.get("llamadas", llamada_id));
  const again = await call("adicional");
  answer(again.llamada_id);
  await rejects(dispatch(again.llamada_id, "registrar_adicional", { message_id: "M16" }, store), 409);
  assert.equal(store.all("adicionales").length, 1);
});

test("descartar on an adicional stores no row and keeps the respaldo number", async () => {
  const { llamada_id } = await call("adicional");
  answer(llamada_id);
  const r = await dispatch(llamada_id, "descartar", { nota: "Primero hablo con el mandante" }, store);
  assert.equal(r.outcome.estado, "descartado");
  assert.equal(r.outcome.destacado, "Primero hablo con el mandante");
  assert.equal(store.all("adicionales").length, 0);
  assert.equal(store.meta().next_respaldo, 7);
});

test("acusar_recibo and reenviar act on the aviso of the call", async () => {
  const aviso = store.insert("avisos", {
    finding_id: null, to_actor_ids: ["A02"], texto: "Mañana se corta el agua de 9 a 11", creado_at: store.now(),
    plazo_min: 30, deadline_at: null, acuses: {}, estado: "pendiente", llamada_id: null,
  });
  const invocation = { to_actor_id: "A02", motivo: "aviso_sin_acuse", contexto: { aviso }, acciones_permitidas: ["acusar_recibo", "reenviar"] };
  const first = await llamar(invocation, store);
  assert.match(store.get("llamadas", first.llamada_id).opening, /acuse de recibo/);
  answer(first.llamada_id);
  await dispatch(first.llamada_id, "acusar_recibo", { aviso_id: aviso.id }, store);
  const acked = store.get("avisos", aviso.id);
  assert.equal(acked.estado, "acusado");
  assert.ok(Date.parse(acked.acuses.A02) >= Date.parse(store.now()));

  endWebCall(store, store.get("llamadas", first.llamada_id));
  const second = await llamar(invocation, store);
  answer(second.llamada_id);
  await dispatch(second.llamada_id, "reenviar", { aviso_id: aviso.id }, store);
  assert.equal(store.all("messages").filter((m) => m.chat_id === "A02" && m.aviso_id === aviso.id).length, 1);
});

test("pedir_evidencia answers with the evidence and puts the call's photo on screen", async () => {
  const { llamada_id } = await llamar({
    to_actor_id: "A02", motivo: "compromiso_en_riesgo",
    contexto: { finding_id: (await runAudit(store)).cards.find((c) => c.item_id === "P07").id, foto: "foto-12.jpg" },
    acciones_permitidas: ["confirmar_accion", "pedir_evidencia"],
  }, store);
  answer(llamada_id);
  store.update("llamadas", llamada_id, { foto_visible: null });
  const r = await dispatch(llamada_id, "pedir_evidencia", { ref: "M11" }, store);
  assert.match(r.result, /cajas de derivación/);
  assert.equal(store.get("llamadas", llamada_id).foto_visible, "foto-12.jpg");
  assert.equal(store.get("llamadas", llamada_id).outcome, null);
});

test("the dispatcher rejects unknown tools, tools not allowed and ids from another context", async () => {
  const { llamada_id } = await call("incidencia");
  answer(llamada_id);
  await rejects(dispatch(llamada_id, "borrar_todo", {}, store), 400);
  await rejects(dispatch(llamada_id, "registrar_adicional", { message_id: "M16" }, store), 403);
  await rejects(dispatch(llamada_id, "confirmar_accion", { finding_id: "C-escalera" }, store), 403);
  assert.equal(store.get("llamadas", llamada_id).decisiones.length, 0);
});

for (const [motivo, contexto, nota] of [
  ["marcaje_pendiente", {}, "No puedo avisar ahora"],
  ["foto_pendiente", { worker_id: "T16" }, "No puedo mandar la foto"],
]) {
  test(`${motivo} accepts a refusal without changing attendance`, async () => {
    const workers = store.all("workers");
    const { llamada_id } = await llamar({ to_actor_id: "A06", motivo, contexto, ensayo: true }, store);
    answer(llamada_id);
    const { outcome } = await dispatch(llamada_id, "descartar", { nota }, store);
    assert.equal(outcome.titulo, "Recordatorio sin confirmar");
    assert.equal(outcome.destacado, nota);
    assert.deepEqual(store.all("workers"), workers);
    const reminder = store.get("llamadas", llamada_id);
    assert.match(reminder.variables.acciones, /descartar\(nota\)/);
    assert.equal(reminder.botones.si.label, "Recibido");
    assert.equal(reminder.botones.no.tool, "descartar");
  });
}

test("llamar rejects unknown actions and a phone transport without its env vars", async () => {
  const base = await EJEMPLOS.incidencia.build(store);
  await rejects(llamar({ ...base, acciones_permitidas: ["confirmar_accion", "pagar"] }, store), 400);
  await rejects(llamar({ ...base, transporte: "telefono", to_number: "+56900000000" }, store), 409);
});

test("a zone dispatch defaults to the urgent video request and records a refusal without changing the crew", async () => {
  const workers = store.all("workers");
  const { llamada_id: id, transporte, simulado, derivacion } = await llamar({
    to_actor_id: "A06", motivo: "dirigirse_a_zona",
    contexto: { worker_id: "T16", zona: "  Oficina 7 " }, ensayo: true,
  }, store);
  const c = store.get("llamadas", id);
  assert.equal(transporte, "webrtc");
  assert.equal(simulado, true);
  assert.equal(c.to_id, "A06");
  assert.equal(derivacion.trabajador, "Daniel Toribio");
  assert.deepEqual(c.contexto, { worker_id: "T16", zona: "Oficina 7", variante: "inmediato_sin_video" });
  assert.match(c.opening, /Daniel Toribio.*ahora mismo a Oficina 7/);
  assert.match(c.variables.hechos, /video de avance.*Daniel Toribio/);
  assert.match(c.variables.pregunta, /avisar que vaya ahora/);
  assert.deepEqual(c.acciones, ["confirmar_recordatorio", "descartar"]);
  answer(id);
  await rejects(dispatch(id, "descartar", {}, store), 400);
  const { outcome } = await dispatch(id, "descartar", { nota: "No hay acceso" }, store);
  assert.equal(outcome.estado, "descartado");
  assert.equal(outcome.destacado, "No hay acceso");
  assert.deepEqual(store.all("workers"), workers);
});

test("zone dispatch requires a worker from the crew, a nonempty zone, and a supported variant", async () => {
  for (const contexto of [
    { worker_id: "T16" }, { worker_id: "T16", zona: "  " },
    { worker_id: "T16", zona: 7 }, { worker_id: "T16", zona: "a".repeat(81) },
    { zona: "Oficina 7" }, { worker_id: "T01", zona: "Oficina 7" },
    { worker_id: "T16", zona: "Oficina 7", variante: "constructor" },
    { worker_id: "T16", zona: "Oficina 7", variante: null },
  ]) {
    await rejects(llamar({ to_actor_id: "A06", motivo: "dirigirse_a_zona", contexto }, store), 400);
  }
  assert.deepEqual(store.all("llamadas"), []);
});

test("the voice agent declares every client action and its arguments", () => {
  const params = Object.fromEntries(CONFIG.tools.map(t => [t.name, Object.keys(t.parameters.properties)]));
  assert.deepEqual(Object.keys(params).sort(), Object.keys(ACTIONS).sort());
  assert.deepEqual(params, {
    confirmar_recordatorio: [],
    mover_partida: ["finding_id", "nueva_hora", "option"],
    confirmar_accion: ["finding_id", "option"],
    descartar: ["finding_id", "nota"],
    registrar_adicional: ["message_id", "nota"],
    acusar_recibo: ["aviso_id"],
    reenviar: ["aviso_id"],
    pedir_evidencia: ["ref"],
  });
  assert.deepEqual(CONFIG.tools.find(t => t.name === "reenviar").parameters.required, ["aviso_id"]);
});

test("an escalation response never acknowledges other recipients", async () => {
  for (const recipients of [["A05", "A07"], ["A02", "A07"]]) {
    const aviso = store.insert("avisos", {
      to_actor_ids: recipients, texto: "Aviso de prueba", acuses: {}, estado: "escalado",
      escalamiento_motivo: "aviso_sin_acuse", historial: [],
    });
    const { llamada_id } = await llamar({
      to_actor_id: "A02", motivo: "aviso_sin_acuse", contexto: { aviso_id: aviso.id },
      acciones_permitidas: ["acusar_recibo"],
    }, store);
    answer(llamada_id);
    await dispatch(llamada_id, "acusar_recibo", { aviso_id: aviso.id }, store);
    const updated = store.get("avisos", aviso.id);
    assert.equal(updated.estado, "escalado");
    assert.deepEqual(Object.keys(updated.acuses), recipients.includes("A02") ? ["A02"] : []);
    assert.equal(updated.historial.at(-1).tipo, recipients.includes("A02") ? "aviso.acusado" : "escalamiento.recibido");
    endWebCall(store, store.get("llamadas", llamada_id));
  }
});

test("registering an additional requires a call to the jefe de obra", async () => {
  const invocation = await EJEMPLOS.adicional.build(store);
  await rejects(llamar({ ...invocation, to_actor_id: "A05" }, store), 403);
  assert.equal(store.all("llamadas").length, 0);
});

test("a call to the torre puts an aviso without acuse first and says when nothing is pending", async () => {
  process.env.LLAMADA_NUMBER_A05 = "+56911112222";
  try {
    assert.equal(e164("9 1111 2222"), "+56911112222");
    assert.equal(e164("sip:56911112222@pbx.example.com"), "+56911112222");
    assert.equal(e164("anonymous"), null);

    const calm = await answerIncoming({ caller_id: "+56 9 1111 2222" }, store);
    assert.match(calm.variables.apertura, /No tienes nada pendiente/);
    assert.deepEqual(store.get("llamadas", calm.llamada_id).acciones, []);

    const aviso = store.insert("avisos", { to_actor_ids: ["A05"], texto: "Mañana se corta el agua a las 8", acuses: {}, estado: "pendiente", historial: [] });
    const { llamada_id, variables } = await answerIncoming({ caller_id: "56911112222" }, store);
    assert.match(variables.apertura, /Tienes 1 pendiente; el más urgente es mañana se corta el agua a las 8/);
    assert.equal(variables.llamada_id, llamada_id);
    const call = store.get("llamadas", llamada_id);
    assert.deepEqual(call.acciones, ["acusar_recibo", "reenviar"]);
    await dispatch(llamada_id, "acusar_recibo", { aviso_id: aviso.id }, store);
    assert.ok(store.get("avisos", aviso.id).acuses.A05);
  } finally {
    delete process.env.LLAMADA_NUMBER_A05;
  }
});

test("after a restart a phone call that cannot be followed is closed instead of ringing forever", () => {
  const ringing = store.insert("llamadas", { transporte: "telefono", status: "sonando", transcript: [], transport_ref: { conversation_id: "conv_1" } });
  const web = store.insert("llamadas", { transporte: "webrtc", status: "sonando", transcript: [] });
  resumePhoneCalls(store);
  assert.equal(store.get("llamadas", ringing.id).status, "terminada");
  assert.equal(store.get("llamadas", web.id).status, "sonando");
});
