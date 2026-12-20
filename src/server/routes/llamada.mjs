// HTTP side of the llamadas (src/llamada/servicio.mjs). Any piece starts one with POST /api/llamadas;
// the phone page answers, streams the transcript and runs client tools through the dispatcher.
// ElevenLabs calls /api/llamadas/telefono/* during a phone call, with x-torre-token instead of the
// password of the screens.
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { CONFIG, ElevenLabsError, conversationToken, phoneDestination, phoneReady, realCallReady } from "../../llamada/agente.mjs";
import { ACTIVE, CallError, answerIncoming, attendanceCrews, cardActions, dispatch, endWebCall, llamar, pendingPhotos, resumePhoneCalls } from "../../llamada/servicio.mjs";
import { EJEMPLOS } from "../../llamada/ejemplos.mjs";

const WHO = ["agente", "persona"];
const text = (v) => (typeof v === "string" ? v.trim() : "");

const sessions = new WeakMap();

export function init(store) {
  // An in-memory answer session cannot survive a server restart.
  for (const call of store.all("llamadas")) {
    if (call.transporte !== "webrtc" || call.status !== "en_curso") continue;
    if (call.outcome) endWebCall(store, call);
    else store.update("llamadas", call.id, { status: "sonando" });
  }
  resumePhoneCalls(store);
}

const digest = (v) => createHash("sha256").update(String(v)).digest();

/** ElevenLabs sends LLAMADA_WEBHOOK_TOKEN in x-torre-token. Without the variable the webhooks do not exist. */
function authorizeWebhook(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const token = process.env.LLAMADA_WEBHOOK_TOKEN;
  if (!token) throw new CallError(404, "not found");
  const given = req.headers["x-torre-token"];
  if (typeof given !== "string" || !timingSafeEqual(digest(given), digest(token))) {
    throw new CallError(401, "Token de la torre inválido");
  }
}

const webhook = (fn) => async (req, res, ctx) => {
  try {
    authorizeWebhook(req, res);
    await fn(req, res, ctx);
  } catch (err) {
    if (err instanceof CallError) return ctx.send(err.status, { ok: false, error: err.message });
    throw err;
  }
};

function authorize(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const { host, origin, authorization } = req.headers;
  if (origin && origin !== `https://${host}` && origin !== `http://${host}`) {
    throw new CallError(403, "Origen no autorizado");
  }
  const password = process.env.LLAMADA_PASSWORD;
  if (!password) {
    const direct = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress)
      && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
      && !Object.keys(req.headers).some(h => h === "forwarded" || h.startsWith("x-forwarded-") || h === "cf-connecting-ip");
    if (!direct || realCallReady()) throw new CallError(403, "Configura el acceso a llamadas para usar voz real u otro dispositivo");
    return;
  }
  const expected = Buffer.from(`Basic ${Buffer.from("torre:" + password).toString("base64")}`);
  const actual = Buffer.from(authorization || "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    res.setHeader("WWW-Authenticate", 'Basic realm="Llamadas", charset="UTF-8"');
    throw new CallError(401, "Ingresa las credenciales de llamadas");
  }
}

// CallError and ElevenLabsError carry a message safe to show; anything else is a bug.
const guarded = (fn) => async (req, res, ctx) => {
  try {
    authorize(req, res);
    await fn(req, res, ctx);
  } catch (err) {
    if (err instanceof CallError) return ctx.send(err.status, { error: err.message });
    if (err instanceof ElevenLabsError) return ctx.send(502, { error: err.message });
    throw err;
  }
};

function webCall(ctx) {
  const call = ctx.store.get("llamadas", ctx.params.id);
  if (!call) throw new CallError(404, "No existe esa llamada");
  if (call.transporte !== "webrtc") throw new CallError(409, "Esta llamada es telefónica");
  return call;
}

function answered(req, ctx) {
  const call = webCall(ctx);
  if (call.status !== "en_curso") throw new CallError(409, "La llamada debe estar contestada");
  const session = sessions.get(ctx.store);
  if (session?.id !== call.id || session.key !== req.headers["x-call-session"]) {
    throw new CallError(403, "Solo puede operar el teléfono que contestó");
  }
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
    acciones_permitidas: cardActions(card), ensayo,
  };
}

export const routes = [
  {
    // Conversation initiation webhook: someone calls the torre's number.
    method: "POST", path: "/api/llamadas/telefono/inicio",
    handler: webhook(async (req, res, ctx) => {
      const body = ctx.body || {};
      const { variables } = await answerIncoming({
        caller_id: body.caller_id, conversation_id: text(body.conversation_id) || null, call_sid: text(body.call_sid) || null,
      }, ctx.store);
      ctx.send(200, { type: "conversation_initiation_client_data", dynamic_variables: variables });
    }),
  },
  {
    // A webhook tool of the phone agent. Body: the tool's arguments plus llamada_id.
    method: "POST", path: "/api/llamadas/telefono/:tool",
    handler: webhook(async (req, res, ctx) => {
      const { llamada_id, ...args } = ctx.body || {};
      const call = ctx.store.get("llamadas", text(llamada_id));
      if (!call) throw new CallError(404, "No existe esa llamada");
      if (call.transporte !== "telefono") throw new CallError(409, "Esa llamada no es telefónica");
      const { result } = await dispatch(call.id, ctx.params.tool, args, ctx.store);
      ctx.send(200, { ok: true, resultado: result });
    }),
  },
  {
    method: "GET", path: "/api/llamadas/estado",
    handler: guarded((req, res, ctx) => {
      const telefono = phoneReady() && ctx.store.all("actors").some(phoneDestination);
      ctx.send(200, {
        real: realCallReady(), webrtc_real: realCallReady(), telefono,
        telefono_por_defecto: telefono && process.env.LLAMADA_TRANSPORTE === "telefono",
        ejemplos: Object.entries(EJEMPLOS).map(([id, e]) => ({ id, nombre: e.nombre })),
      });
    }),
  },
  {
    method: "GET", path: "/api/llamadas/marcajes",
    handler: guarded((req, res, ctx) => {
      const state = ctx.store.snapshot();
      ctx.send(200, { cuadrillas: attendanceCrews(state), fotos: pendingPhotos(state) });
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
      const call = webCall(ctx);
      if (call.status !== "sonando") throw new CallError(409, "Esa llamada ya no está sonando");
      const key = randomUUID();
      sessions.set(ctx.store, { id: call.id, key, issued: false });
      ctx.send(200, { session: key, call: ctx.store.update("llamadas", call.id, { status: "en_curso" }) });
    }),
  },
  {
    // Mints a short-lived WebRTC token for a live call. The API key never leaves the server.
    method: "GET", path: "/api/llamadas/:id/token",
    handler: guarded(async (req, res, ctx) => {
      const call = answered(req, ctx);
      const session = sessions.get(ctx.store);
      if (session.issued) throw new CallError(409, "Ya se solicitó la conexión de voz");
      if (call.simulado) return ctx.send(200, { simulado: true, motivo: "Modo ensayo" });
      if (!realCallReady()) {
        toSimulated(ctx.store, call, "Falta la llave de ElevenLabs");
        return ctx.send(200, { simulado: true, motivo: "Falta la llave de ElevenLabs" });
      }
      session.issued = true;
      try {
        const token = await conversationToken();
        answered(req, ctx);
        ctx.send(200, { simulado: false, conversationToken: token, variables: call.variables });
      } catch (err) {
        if (!(err instanceof ElevenLabsError)) throw err;
        answered(req, ctx);
        toSimulated(ctx.store, call, err.message);
        ctx.send(200, { simulado: true, motivo: err.message });
      }
    }),
  },
  {
    method: "POST", path: "/api/llamadas/:id/ensayo",
    handler: guarded((req, res, ctx) => {
      const call = answered(req, ctx);
      ctx.send(200, { call: toSimulated(ctx.store, call, text(ctx.body?.motivo) || "Pasó a modo ensayo") });
    }),
  },
  {
    method: "POST", path: "/api/llamadas/:id/linea",
    handler: guarded((req, res, ctx) => {
      const call = answered(req, ctx);
      const line = text(ctx.body?.text);
      if (!WHO.includes(ctx.body?.who) || !line) throw new CallError(400, "who debe ser agente o persona, con texto");
      const transcript = [...call.transcript, { who: ctx.body.who, text: line, at: new Date().toISOString() }];
      ctx.send(200, { call: ctx.store.update("llamadas", call.id, { transcript }) });
    }),
  },
  {
    method: "POST", path: "/api/llamadas/:id/herramientas/:tool",
    handler: guarded(async (req, res, ctx) => {
      const call = answered(req, ctx);
      ctx.send(200, await dispatch(call.id, ctx.params.tool, ctx.body || {}, ctx.store));
    }),
  },
  {
    method: "POST", path: "/api/llamadas/:id/colgar",
    handler: guarded((req, res, ctx) => {
      const call = webCall(ctx);
      if (call.status === "en_curso") answered(req, ctx);
      if (!ACTIVE.includes(call.status)) return ctx.send(200, { call });
      sessions.delete(ctx.store);
      ctx.send(200, { call: endWebCall(ctx.store, call) });
    }),
  },
];
