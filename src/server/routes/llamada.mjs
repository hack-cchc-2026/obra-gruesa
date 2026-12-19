// The llamada del adicional: the operator makes the jurado's phone ring, the torre de control
// reads out today's posible adicional and the person approves or declines it. The real voice runs
// on ElevenLabs in the browser; without the key the same screens run as "Llamada simulada".
import {
  CONFIG, ElevenLabsError, conversationToken, findAdicional, firstMessage, realCallReady, render,
} from "../../llamada/agente.mjs";

const ACTIVE = ["sonando", "en_curso"];
const WHO = ["agente", "persona"];
const APPROVER = "Administrador de contrato";

const activeCall = (store) => store.all("calls").filter((c) => ACTIVE.includes(c.status)).at(-1) || null;
const callFor = (store, id) => (id ? store.get("calls", id) : activeCall(store));
const text = (v) => (typeof v === "string" ? v.trim() : "");

async function ring(store, { ensayo }) {
  const adicional = await findAdicional(store.snapshot());
  if (!adicional) return null;
  for (const c of store.all("calls").filter((c) => ACTIVE.includes(c.status))) {
    store.update("calls", c.id, { status: "terminada", ended_at: store.now() });
  }
  const simulado = Boolean(ensayo) || !realCallReady();
  const { vars } = adicional;
  return store.insert("calls", {
    finding_ids: [], to_id: null, to_label: APPROVER,
    provider: simulado ? "navegador" : "elevenlabs", simulado, status: "sonando",
    opening: firstMessage(vars), questions: [], transcript: [], outcome: null,
    started_at: store.now(), ended_at: null,
    variables: vars, adicional,
    lines: { registrado: render(CONFIG.ensayo.registrado, vars), descartado: render(CONFIG.ensayo.descartado, vars) },
  });
}

function toSimulated(store, call, reason) {
  if (call.simulado) return call;
  return store.update("calls", call.id, { simulado: true, provider: "navegador", fallback_reason: reason });
}

/** Creates or updates the one adicional row of this call's source message. */
function decide(store, call, { estado, nota = "", motivo = "" }) {
  const src = call.adicional;
  const existing = store.find("adicionales", (a) => a.message_id === src.message_id)[0] || null;
  if (existing?.estado === "registrado") return { adicional: existing, duplicate: true };
  const meta = store.meta();
  const base = {
    message_id: src.message_id, item_id: src.item_id, front_id: src.front_id, author_id: src.author_id,
    partida: src.vars.partida, frente: src.vars.frente,
    personas: src.people, horas: src.hours, hh: src.hh, motivo: src.motivo, evidencia: src.evidence,
    call_id: call.id, simulado: call.simulado, at: store.now(),
  };
  const row = estado === "registrado"
    ? { ...base, estado, respaldo: src.respaldo, aprobado_por: `${APPROVER}, por llamada${call.simulado ? " simulada" : ""}`, nota, motivo_descarte: null }
    : { ...base, estado, respaldo: null, aprobado_por: null, nota: "", motivo_descarte: motivo };
  const adicional = existing ? store.update("adicionales", existing.id, row) : store.insert("adicionales", row);
  if (estado === "registrado") store.setMeta({ next_respaldo: Number(src.respaldo) + 1 });
  store.update("calls", call.id, {
    outcome: {
      summary: estado === "registrado" ? `Adicional registrado, respaldo N° ${src.respaldo}` : `No se registró: ${motivo}`,
      answers: [], adicional_id: adicional.id, estado,
    },
  });
  return { adicional, duplicate: false };
}

export const routes = [
  {
    method: "GET", path: "/api/llamada/adicional",
    handler: async (req, res, ctx) => {
      const adicional = await findAdicional(ctx.store.snapshot());
      ctx.send(200, { real: realCallReady(), adicional, opening: adicional ? firstMessage(adicional.vars) : null });
    },
  },
  {
    method: "POST", path: "/api/llamada/sonar",
    handler: async (req, res, ctx) => {
      const call = await ring(ctx.store, { ensayo: ctx.body?.ensayo });
      if (!call) return ctx.send(409, { error: "Hoy no hay un posible adicional que llamar" });
      ctx.send(200, { call });
    },
  },
  {
    method: "POST", path: "/api/llamada/contestar",
    handler: (req, res, ctx) => {
      const call = callFor(ctx.store, ctx.body?.call_id);
      if (!call || call.status !== "sonando") return ctx.send(409, { error: "No hay una llamada sonando" });
      ctx.send(200, { call: ctx.store.update("calls", call.id, { status: "en_curso" }) });
    },
  },
  {
    // Mints a short-lived WebRTC token. The API key never leaves the server.
    method: "GET", path: "/api/llamada/token",
    handler: async (req, res, ctx) => {
      const call = callFor(ctx.store, ctx.query.call_id);
      if (!call || !ACTIVE.includes(call.status)) return ctx.send(409, { error: "No hay una llamada activa" });
      if (call.simulado) return ctx.send(200, { simulado: true, motivo: "Modo ensayo" });
      if (!realCallReady()) {
        toSimulated(ctx.store, call, "Falta la llave de ElevenLabs");
        return ctx.send(200, { simulado: true, motivo: "Falta la llave de ElevenLabs" });
      }
      try {
        const token = await conversationToken();
        ctx.send(200, { simulado: false, conversationToken: token, variables: call.variables });
      } catch (err) {
        if (!(err instanceof ElevenLabsError)) throw err;
        toSimulated(ctx.store, call, err.message);
        ctx.send(200, { simulado: true, motivo: err.message });
      }
    },
  },
  {
    method: "POST", path: "/api/llamada/ensayo",
    handler: (req, res, ctx) => {
      const call = callFor(ctx.store, ctx.body?.call_id);
      if (!call) return ctx.send(409, { error: "No hay una llamada activa" });
      ctx.send(200, { call: toSimulated(ctx.store, call, text(ctx.body?.motivo) || "Pasó a modo ensayo") });
    },
  },
  {
    method: "POST", path: "/api/llamada/linea",
    handler: (req, res, ctx) => {
      const call = callFor(ctx.store, ctx.body?.call_id);
      const line = text(ctx.body?.text);
      if (!call) return ctx.send(409, { error: "No hay una llamada activa" });
      if (!WHO.includes(ctx.body?.who) || !line) return ctx.send(400, { error: "who debe ser agente o persona, con texto" });
      const transcript = [...call.transcript, { who: ctx.body.who, text: line, at: new Date().toISOString() }];
      ctx.send(200, { call: ctx.store.update("calls", call.id, { transcript }) });
    },
  },
  {
    method: "POST", path: "/api/llamada/registrar",
    handler: (req, res, ctx) => {
      const call = callFor(ctx.store, ctx.body?.call_id);
      if (!call) return ctx.send(409, { error: "No hay una llamada activa" });
      ctx.send(200, decide(ctx.store, call, { estado: "registrado", nota: text(ctx.body?.nota) }));
    },
  },
  {
    method: "POST", path: "/api/llamada/descartar",
    handler: (req, res, ctx) => {
      const call = callFor(ctx.store, ctx.body?.call_id);
      const motivo = text(ctx.body?.motivo);
      if (!call) return ctx.send(409, { error: "No hay una llamada activa" });
      if (!motivo) return ctx.send(400, { error: "Para descartar, falta el motivo" });
      const result = decide(ctx.store, call, { estado: "descartado", motivo });
      if (result.duplicate) return ctx.send(409, { error: "Ese adicional ya quedó registrado", ...result });
      ctx.send(200, result);
    },
  },
  {
    method: "POST", path: "/api/llamada/colgar",
    handler: (req, res, ctx) => {
      const call = callFor(ctx.store, ctx.body?.call_id);
      if (!call) return ctx.send(409, { error: "No hay una llamada activa" });
      if (!ACTIVE.includes(call.status)) return ctx.send(200, { call });
      ctx.send(200, { call: ctx.store.update("calls", call.id, { status: "terminada", ended_at: ctx.store.now() }) });
    },
  },
];
