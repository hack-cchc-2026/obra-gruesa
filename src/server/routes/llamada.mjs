// HTTP side of the llamadas (src/llamada/servicio.mjs). Any piece starts one with POST /api/llamadas;
// the phone page answers, streams the transcript and runs client tools through the dispatcher.
import { CONFIG, ElevenLabsError, conversationToken, phoneReady, realCallReady } from "../../llamada/agente.mjs";
import { ACTIVE, CallError, dispatch, llamar } from "../../llamada/servicio.mjs";
import { EJEMPLOS } from "../../llamada/ejemplos.mjs";

const WHO = ["agente", "persona"];
const text = (v) => (typeof v === "string" ? v.trim() : "");

// CallError and ElevenLabsError carry a message safe to show; anything else is a bug.
const guarded = (fn) => async (req, res, ctx) => {
  try {
    await fn(req, res, ctx);
  } catch (err) {
    if (err instanceof CallError) return ctx.send(err.status, { error: err.message });
    if (err instanceof ElevenLabsError) return ctx.send(502, { error: err.message });
    throw err;
  }
};

function callOf(ctx) {
  const call = ctx.store.get("llamadas", ctx.params.id);
  if (!call) throw new CallError(404, "No existe esa llamada");
  return call;
}

function toSimulated(store, call, reason) {
  if (call.simulado) return call;
  return store.update("llamadas", call.id, { simulado: true, fallback_reason: reason });
}

/** A card of /manana calls its responsable or the jefe de obra (agente.json: llamar_desde_carta). */
function cardInvocation(store, { finding_id, a, ensayo }) {
  const card = store.get("findings", finding_id);
  if (!card) throw new CallError(404, "No existe esa carta");
  const target = a || CONFIG.llamar_desde_carta;
  const to = target === "responsable"
    ? card.action?.to_id
    : store.all("actors").find((x) => x.role === "jefe_de_obra")?.id;
  return {
    to_actor_id: to, motivo: "compromiso_en_riesgo", contexto: { finding_id: card.id },
    acciones_permitidas: ["confirmar_accion", "descartar", "pedir_evidencia"], ensayo,
  };
}

export const routes = [
  {
    method: "GET", path: "/api/llamadas/estado",
    handler: (req, res, ctx) => ctx.send(200, {
      real: realCallReady(), telefono: phoneReady(),
      ejemplos: Object.entries(EJEMPLOS).map(([id, e]) => ({ id, nombre: e.nombre })),
    }),
  },
  {
    // Body: an invocation of llamar(), or { finding_id } to call about a card of /manana.
    method: "POST", path: "/api/llamadas",
    handler: guarded(async (req, res, ctx) => {
      const body = ctx.body || {};
      const invocation = body.finding_id ? cardInvocation(ctx.store, body) : body;
      ctx.send(200, await llamar(invocation, ctx.store));
    }),
  },
  {
    method: "POST", path: "/api/llamadas/ejemplos/:id",
    handler: guarded(async (req, res, ctx) => {
      const ejemplo = EJEMPLOS[ctx.params.id];
      if (!ejemplo) throw new CallError(404, "No existe ese ejemplo");
      const invocation = await ejemplo.build(ctx.store);
      if (!invocation) throw new CallError(409, "Hoy no hay nada que llamar en ese ejemplo");
      ctx.send(200, await llamar({ ...invocation, ensayo: ctx.body?.ensayo }, ctx.store));
    }),
  },
  {
    method: "POST", path: "/api/llamadas/:id/contestar",
    handler: guarded((req, res, ctx) => {
      const call = callOf(ctx);
      if (call.status !== "sonando") throw new CallError(409, "Esa llamada ya no está sonando");
      ctx.send(200, { call: ctx.store.update("llamadas", call.id, { status: "en_curso" }) });
    }),
  },
  {
    // Mints a short-lived WebRTC token for a live call. The API key never leaves the server.
    method: "GET", path: "/api/llamadas/:id/token",
    handler: guarded(async (req, res, ctx) => {
      const call = callOf(ctx);
      if (!ACTIVE.includes(call.status)) throw new CallError(409, "Esa llamada no está activa");
      if (call.simulado) return ctx.send(200, { simulado: true, motivo: "Modo ensayo" });
      if (!realCallReady()) {
        toSimulated(ctx.store, call, "Falta la llave de ElevenLabs");
        return ctx.send(200, { simulado: true, motivo: "Falta la llave de ElevenLabs" });
      }
      try {
        ctx.send(200, { simulado: false, conversationToken: await conversationToken(), variables: call.variables });
      } catch (err) {
        if (!(err instanceof ElevenLabsError)) throw err;
        toSimulated(ctx.store, call, err.message);
        ctx.send(200, { simulado: true, motivo: err.message });
      }
    }),
  },
  {
    method: "POST", path: "/api/llamadas/:id/ensayo",
    handler: guarded((req, res, ctx) => {
      const call = callOf(ctx);
      ctx.send(200, { call: toSimulated(ctx.store, call, text(ctx.body?.motivo) || "Pasó a modo ensayo") });
    }),
  },
  {
    method: "POST", path: "/api/llamadas/:id/linea",
    handler: guarded((req, res, ctx) => {
      const call = callOf(ctx);
      const line = text(ctx.body?.text);
      if (!WHO.includes(ctx.body?.who) || !line) throw new CallError(400, "who debe ser agente o persona, con texto");
      const transcript = [...call.transcript, { who: ctx.body.who, text: line, at: new Date().toISOString() }];
      ctx.send(200, { call: ctx.store.update("llamadas", call.id, { transcript }) });
    }),
  },
  {
    method: "POST", path: "/api/llamadas/:id/herramientas/:tool",
    handler: guarded(async (req, res, ctx) => ctx.send(200, await dispatch(ctx.params.id, ctx.params.tool, ctx.body || {}, ctx.store))),
  },
  {
    method: "POST", path: "/api/llamadas/:id/colgar",
    handler: guarded((req, res, ctx) => {
      const call = callOf(ctx);
      if (!ACTIVE.includes(call.status)) return ctx.send(200, { call });
      ctx.send(200, { call: ctx.store.update("llamadas", call.id, { status: "terminada", ended_at: ctx.store.now() }) });
    }),
  },
];
