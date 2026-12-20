// Llamadas de la torre de control: any piece (a card, a rule, an agent) starts one with
// llamar({ to_actor_id, motivo, contexto, acciones_permitidas }) -> { llamada_id, transporte, simulado }. The facts come from the
// state the contexto points to, never from hand-written lines. During the call every client tool
// goes through dispatch(), which runs the same code as the app's own buttons.
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { getAvisosService } from "../avisos/servicio.mjs";
import { PHOTO_DIR } from "../store/seed.mjs";
import { decideFinding, sendAction } from "../server/routes/manana.mjs";
import { findAdicional, firstName, lowerFirst, outboundCall, phoneDestination, phoneReady, realCallReady, sentence } from "./agente.mjs";

export const ACTIVE = ["sonando", "en_curso"];

let boundStore = null;
/** The server binds its store at start, so any module can call llamar() with one argument. */
export function bindStore(store) {
  boundStore = store;
}
export class CallError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Codes other pieces pass as motivo, said as a person would.
const MOTIVOS = {
  aviso_sin_acuse: "un aviso con acuse de recibo pendiente",
  restriccion_no_liberada: "una restricción pendiente",
  compromiso_en_riesgo: "un compromiso en riesgo para mañana",
  posible_adicional: "un trabajo fuera de programa de hoy",
};
const spokenMotivo = (m) => MOTIVOS[m] || String(m).replace(/_/g, " ");

const ROLE_LABEL = {
  oficina_tecnica: "oficina técnica", jefe_de_obra: "jefe de obra", capataz: "capataz", calidad: "calidad", bodega: "bodega",
};

// --- context: what the torre knows in this call --------------------------------------------

async function readContext(state, contexto = {}) {
  const ctx = { finding: null, adicional: null, aviso: null, foto: null };
  if (contexto.finding_id) {
    ctx.finding = state.findings.find((f) => f.id === contexto.finding_id) || null;
    if (!ctx.finding) throw new CallError(404, "No existe esa carta");
  }
  if (contexto.adicional_message_id) {
    ctx.adicional = await findAdicional(state, { message_id: contexto.adicional_message_id });
    if (!ctx.adicional) throw new CallError(404, "Ese mensaje no tiene un posible adicional");
  }
  const avisoId = contexto.aviso?.id || contexto.aviso_id;
  if (avisoId) {
    ctx.aviso = (state.avisos || []).find((a) => a.id === avisoId) || null;
    if (!ctx.aviso) throw new CallError(404, "No existe ese aviso");
  }
  if (contexto.vigilancia_id) {
    const watch = ctx.aviso?.vigilancias?.find(v => v.id === contexto.vigilancia_id);
    if (!watch) throw new CallError(404, "No existe esa vigilancia");
    const constraint = state.constraints.find(c => c.id === watch.condicion.constraint_id);
    ctx.watch = { hora: watch.hora, label: constraint?.description || "Restricción sin descripción" };
  }
  if (contexto.foto) {
    const file = basename(contexto.foto);
    if (!existsSync(join(PHOTO_DIR, file))) throw new CallError(404, `No existe la foto ${file}`);
    ctx.foto = file;
  }
  return ctx;
}

/** The facts the torre says and the big screen shows. */
function facts(ctx) {
  if (ctx.finding) {
    const c = ctx.finding;
    const option = c.options?.find((o) => o.recommended) || null;
    return {
      chip: "Compromiso en riesgo", title: c.title, big: null,
      small: c.evidence?.find((e) => e.kind === "programa")?.text || "",
      principal: `${lowerFirst(c.title)}. ${sentence(c.reasons?.[0]?.text || "")}`,
      propuesta: option ? `Te recomiendo ${lowerFirst(option.text)}, así ${option.pro}.` : "",
      lines: [
        `Carta: ${c.title}.`, ...(c.reasons || []).map((r) => `Razón: ${r.text}.`),
        ...(option ? [`Opción recomendada: ${option.text} (a favor: ${option.pro}; en contra: ${option.contra}).`] : []),
      ],
      evidence: (c.evidence || []).map((e) => ({ kind: e.kind, ref: e.ref, label: e.text, text: e.text, photo: e.photo || null })),
    };
  }
  if (ctx.adicional) {
    const a = ctx.adicional;
    const hh = String(a.hh).replace(".", ",");
    return {
      ...a.facts,
      principal: `hoy ${a.people} personas trabajaron la tarde en algo que no está en el programa: ${hh} horas hombre`,
      propuesta: `Tengo ${a.evidencia_dicha}.`,
      lines: [
        `Partida: ${a.partida}, frente ${a.frente}.`, `Qué pasó: ${a.motivo}.`,
        `Cuadrilla: ${a.people} personas × ${String(a.hours).replace(".", ",")} h = ${hh} HH.`,
        `Si se registra, el respaldo es el N° ${a.respaldo}. El cobro lo decide la persona con el mandante.`,
      ],
      evidence: a.evidence,
    };
  }
  if (ctx.watch) {
    const reason = `A las ${ctx.watch.hora} seguía pendiente ${ctx.watch.label}`;
    return {
      chip: "Vigilancia", title: reason, big: null, small: "",
      principal: lowerFirst(reason), propuesta: "", lines: [reason, `Aviso: ${ctx.aviso.texto}`], evidence: [],
    };
  }
  if (ctx.aviso) {
    return {
      chip: "Aviso sin acuse", title: ctx.aviso.texto, big: null, small: "",
      principal: lowerFirst(ctx.aviso.texto), propuesta: "", lines: [`Aviso: ${ctx.aviso.texto}.`], evidence: [],
    };
  }
  return { chip: "Llamada", title: "", big: null, small: "", principal: "", propuesta: "", lines: [], evidence: [] };
}

// --- actions: one per client tool, each the same code path as the app ----------------------

const fail = (status, message) => { throw new CallError(status, message); };
const sameId = (given, expected, what) => {
  if (given && given !== expected) fail(403, `Ese ${what} no es el de esta llamada`);
};

/**
 * The card options that move the partida to another hour: an option with
 * `action: { kind: "mover_partida", nueva_hora }`, or one whose text reads "Mover ... a las HH:MM".
 */
export function moveOptions(card) {
  return (card?.options || []).map((o, i) => {
    const hora = o.action?.kind === "mover_partida" ? o.action.nueva_hora : (/^mover\b.*\ba las (\d{1,2}:\d{2})/i.exec(o.text) || [])[1];
    return hora ? { index: i, text: o.text, pro: o.pro, recommended: Boolean(o.recommended), nueva_hora: hora.padStart(5, "0") } : null;
  }).filter(Boolean);
}

/** The actions a call about a card may offer: its options first, then its own WhatsApp. */
export function cardActions(card) {
  return [...(moveOptions(card).length ? ["mover_partida"] : []), "confirmar_accion", "descartar", "pedir_evidencia"];
}

function sendWhatsApp(store, to_id, text, finding_id) {
  return store.insert("messages", {
    chat_id: to_id, from_id: store.meta().owner_id, text, photo: null, audio: null, buttons: [],
    reply_to: null, at: store.now(), status: "delivered", finding_id,
  });
}

export const ACTIONS = {
  mover_partida: {
    decision: true,
    offer: (ctx) => {
      const c = ctx.finding;
      const opt = moveOptions(c).sort((a, b) => b.recommended - a.recommended)[0];
      if (!opt) return null;
      return {
        args: { finding_id: c.id, nueva_hora: opt.nueva_hora, option: opt.text }, boton: `Sí, a las ${opt.nueva_hora}`,
        dice: "Dale, muévelo.", pregunta: "¿Lo muevo y les aviso?",
        describe: `mover_partida(finding_id="${c.id}", nueva_hora="${opt.nueva_hora}", option="${opt.text}"): mover la partida a las ${opt.nueva_hora} y avisar por WhatsApp al capataz de la partida y a ${c.action ? c.action.label.replace(/^WhatsApp a /, "") : "su responsable"}`,
      };
    },
    run: (store, call, args) => {
      const card = store.get("findings", call.contexto.finding_id);
      sameId(args.finding_id, card?.id, "carta");
      if (card.state !== "pendiente") fail(409, "Esta carta ya se cerró");
      const options = moveOptions(card);
      const opt = options.find((o) => o.text === args.option || String(o.index) === String(args.option))
        || options.find((o) => o.nueva_hora === args.nueva_hora) || null;
      if (!opt || (args.nueva_hora && args.nueva_hora.padStart(5, "0") !== opt.nueva_hora)) fail(403, "Esa hora no es una de las opciones de la carta");
      const state = store.snapshot();
      const item = [...(state.program_items || []), ...(state.program_reference || [])].find((i) => i.id === card.item_id) || null;
      const foreman = state.actors.find((a) => a.id === item?.foreman_id) || null;
      const responsable = state.actors.find((a) => a.id === card.action?.to_id) || null;
      const commitment = (state.commitments || []).find((k) => k.id === card.commitment_id) || null;
      if (commitment) store.update("commitments", commitment.id, { hora_inicio: opt.nueva_hora, moved_from: commitment.hora_inicio });
      const partida = lowerFirst(item?.name || "la partida");
      const pending = (card.reasons || []).map((r) => lowerFirst(r.text)).join("; ");
      const sent = [];
      if (foreman) sent.push(sendWhatsApp(store, foreman.id, `${firstName(foreman)}, mañana ${partida} pasa a las ${opt.nueva_hora}. Lo aprobó el jefe de obra. En la mañana avanza en otro frente.`, card.id));
      if (responsable && responsable.id !== foreman?.id) sent.push(sendWhatsApp(store, responsable.id, `${firstName(responsable)}, ${foreman ? firstName(foreman) : "la cuadrilla"} cierra ${partida} mañana a las ${opt.nueva_hora}. Antes de esa hora tiene que estar resuelto: ${pending}.`, card.id));
      const fresh = store.get("findings", card.id);
      store.update("findings", card.id, { moved: { commitment_id: card.commitment_id || null, nueva_hora: opt.nueva_hora, option: opt.text } });
      decideFinding(store, { ...fresh, history: [...(fresh.history || []), ...sent.map((m) => ({ at: store.now(), text: `WhatsApp a ${state.actors.find((a) => a.id === m.chat_id)?.name}: ${m.text}` }))] }, {
        verdict: "resuelta", note: `aprobado por el jefe de obra por llamada: ${opt.text}`, by: call.to_id,
      });
      const names = sent.map((m) => firstName(state.actors.find((a) => a.id === m.chat_id))).join(" y ");
      return {
        result: `${sentence(partida)} quedó a las ${opt.nueva_hora} y les avisé a ${names || "nadie"} por WhatsApp`,
        outcome: {
          estado: "confirmado", titulo: `Movida a las ${opt.nueva_hora}`, destacado: `Avisé a ${names} por WhatsApp`,
          detalle: sentence(partida), finding_id: card.id, message_ids: sent.map((m) => m.id),
        },
      };
    },
  },

  confirmar_accion: {
    decision: true,
    offer: (ctx) => {
      const c = ctx.finding;
      if (!c?.action) return null;
      return {
        args: { finding_id: c.id }, boton: `Sí, ${c.action.label}`, dice: "Sí, hazlo.",
        pregunta: `¿Le mando el ${c.action.label}?`,
        describe: `confirmar_accion(finding_id="${c.id}"): ${c.action.label}. Texto: "${c.action.text}"`,
      };
    },
    run: (store, call, args) => {
      const card = store.get("findings", call.contexto.finding_id);
      sameId(args.finding_id, card?.id, "carta");
      if (!card?.action) fail(409, "Esta carta no tiene una acción propia");
      if (card.state !== "pendiente") fail(409, "Esta carta ya se cerró");
      const option = typeof args.option === "string" && args.option.trim() ? args.option.trim() : card.action.text;
      const { finding, message } = sendAction(store, card, option);
      return {
        result: `Le mandé el ${card.action.label}`,
        outcome: { estado: "confirmado", titulo: `${card.action.label} enviado`, destacado: card.title, detalle: `"${message.text}"`, finding_id: finding.id },
      };
    },
  },
  registrar_adicional: {
    decision: true,
    offer: (ctx) => ctx.adicional && {
      args: { message_id: ctx.adicional.message_id }, boton: "Regístralo", dice: "Sí, regístralo.",
      pregunta: "¿Lo registro como adicional y te mando el respaldo?",
      describe: `registrar_adicional(message_id="${ctx.adicional.message_id}"): registrarlo como adicional con el respaldo N° ${ctx.adicional.respaldo}`,
    },
    run: async (store, call, args) => {
      const src = await findAdicional(store.snapshot(), { message_id: call.contexto.adicional_message_id });
      sameId(args.message_id, src?.message_id, "mensaje");
      if (!src) fail(409, "Ya no está el posible adicional");
      if (store.get("adicionales", adicionalId(src))) fail(409, "Ese adicional ya quedó registrado");
      const adicional = store.insert("adicionales", {
        id: adicionalId(src), respaldo: src.respaldo, partida_id: src.item_id,
        personas: src.people, horas: src.hours, hh: src.hh, evidencia: src.evidence,
        aprobado_por: `${call.to_nombre}, por llamada${call.simulado ? " simulada" : ""}`, aprobado_at: store.now(),
      });
      store.setMeta({ next_respaldo: Number(src.respaldo) + 1 });
      return {
        result: `Quedó registrado como adicional con el respaldo N° ${src.respaldo}`,
        outcome: {
          estado: "confirmado", titulo: "Adicional registrado", destacado: `Respaldo N° ${src.respaldo}`,
          detalle: `${src.facts.big} · ${src.facts.small} · ${src.partida}`, evidencia: src.evidence,
          aviso: "Todavía no se cobra nada: el cobro se decide con el mandante.", adicional_id: adicional.id,
        },
      };
    },
  },
  acusar_recibo: {
    decision: true,
    offer: (ctx) => ctx.aviso && {
      args: { aviso_id: ctx.aviso.id }, boton: "Recibido", dice: "Recibido.",
      pregunta: "¿Me confirmas que lo recibiste?",
      describe: `acusar_recibo(aviso_id="${ctx.aviso.id}"): dejar constancia de que lo recibió`,
    },
    run: async (store, call, args) => {
      const aviso = store.get("avisos", call.contexto.aviso_id);
      sameId(args.aviso_id, aviso?.id, "aviso");
      if (!aviso) fail(409, "Ya no está el aviso");
      if (aviso.acuses?.[call.to_id]) fail(409, "Ese aviso ya tiene tu acuse de recibo");
      if (aviso.to_actor_ids.includes(call.to_id)) {
        await getAvisosService(store).acusarRecibo(aviso.id, { actor_id: call.to_id });
      } else {
        const event = {
          tipo: "escalamiento.recibido", at: store.now(), actor_id: call.to_id, llamada_id: call.id,
          texto: `${call.to_nombre} recibió el escalamiento por llamada`,
        };
        store.update("avisos", aviso.id, { historial: [...(aviso.historial || []), event] });
        return {
          result: "Quedó registrada la recepción del escalamiento",
          outcome: { estado: "confirmado", titulo: "Escalamiento recibido", destacado: aviso.texto, detalle: event.texto },
        };
      }
      return {
        result: "Quedó tu acuse de recibo",
        outcome: { estado: "confirmado", titulo: "Acuse de recibo", destacado: aviso.texto, detalle: `${call.to_nombre} lo recibió por llamada` },
      };
    },
  },
  reenviar: {
    decision: true,
    offer: (ctx) => ctx.aviso && {
      args: { aviso_id: ctx.aviso.id }, boton: "Mándamelo por WhatsApp", dice: "Mándamelo por escrito.",
      pregunta: "¿Te lo mando por WhatsApp?",
      describe: `reenviar(aviso_id="${ctx.aviso.id}"): mandarle el aviso por WhatsApp`,
    },
    run: (store, call, args) => {
      const aviso = store.get("avisos", call.contexto.aviso_id);
      sameId(args.aviso_id, aviso?.id, "aviso");
      if (!aviso) fail(409, "Ya no está el aviso");
      const message = store.insert("messages", {
        chat_id: call.to_id, from_id: store.meta().owner_id, text: aviso.texto, photo: null, audio: null,
        buttons: [], reply_to: null, at: store.now(), status: "delivered", aviso_id: aviso.id,
      });
      return {
        result: "Te lo mandé por WhatsApp",
        outcome: { estado: "confirmado", titulo: "Aviso reenviado por WhatsApp", destacado: aviso.texto, detalle: call.to_nombre, message_id: message.id },
      };
    },
  },
  descartar: {
    decision: true,
    offer: (ctx) => (ctx.finding || ctx.adicional) && {
      args: ctx.finding ? { finding_id: ctx.finding.id } : {}, boton: "No, todavía", dice: "No, todavía no.",
      nota: "Lo dejó para después",
      describe: `descartar(${ctx.finding ? `finding_id="${ctx.finding.id}", ` : ""}nota): no hacer nada y anotar la razón`,
    },
    run: async (store, call, args) => {
      const nota = typeof args.nota === "string" ? args.nota.trim() : "";
      if (!nota) fail(400, "Para descartar, falta la nota");
      if (call.contexto.finding_id) {
        const card = store.get("findings", call.contexto.finding_id);
        sameId(args.finding_id, card?.id, "carta");
        if (card.state !== "pendiente") fail(409, "Esta carta ya se cerró");
        const finding = decideFinding(store, card, { verdict: "descartada", note: nota, by: call.to_id });
        return {
          result: "No hice nada y dejé anotada tu razón",
          outcome: { estado: "descartado", titulo: "No se hizo nada", destacado: nota, detalle: card.title, finding_id: finding.id },
        };
      }
      const src = await findAdicional(store.snapshot(), { message_id: call.contexto.adicional_message_id });
      if (store.get("adicionales", adicionalId(src))) fail(409, "Ese adicional ya quedó registrado");
      return {
        result: "No lo registré y dejé anotada tu razón",
        outcome: { estado: "descartado", titulo: "No se registró el adicional", destacado: nota, detalle: `${src.facts.big} · ${src.partida}` },
      };
    },
  },
  pedir_evidencia: {
    decision: false,
    offer: (ctx) => {
      const f = facts(ctx);
      if (!f.evidence.length && !ctx.foto) return null;
      return { describe: `pedir_evidencia(ref): una de ${[...f.evidence.map((e) => e.ref), ctx.foto].filter(Boolean).flat().join(", ")}` };
    },
    run: (store, call, args) => {
      const ev = call.hechos.evidence;
      const hit = (args.ref && ev.find((e) => [].concat(e.ref).includes(args.ref))) || ev[0] || null;
      const photo = hit?.photo || (args.ref && basename(args.ref) === call.foto ? call.foto : null) || call.foto;
      if (!hit && !photo) fail(404, "No tengo esa evidencia");
      if (photo) store.update("llamadas", call.id, { foto_visible: photo });
      return { result: hit ? hit.text : `Te muestro la foto ${photo} en la pantalla` };
    },
  },
};

// One adicional per source message, so a repeated "sí" never registers it twice.
const adicionalId = (src) => `adicional-${src.message_id}`;

const storedContext = ({ aviso, ...rest }, ctx) => ({ ...rest, ...(ctx.aviso ? { aviso_id: ctx.aviso.id } : {}) });

// --- transports ----------------------------------------------------------------------------

export const TRANSPORTS = {
  // The phone page (/llamada) picks the ringing call up over SSE and opens WebRTC with a token.
  webrtc: { ready: () => true },
  // A real phone number through ElevenLabs (Twilio or SIP). Client tools need a browser, so on a
  // phone line the decisions arrive only after ElevenLabs tools are switched to webhooks.
  telefono: {
    ready: phoneReady,
    start: async (call, { to_number }) => {
      if (!to_number) throw new CallError(400, "Para llamar por teléfono, falta to_number");
      const r = await outboundCall({ to_number, dynamic_variables: call.variables });
      return { conversation_id: r.conversation_id, call_sid: r.callSid };
    },
  },
};

// --- the service ---------------------------------------------------------------------------

/**
 * Starts a call. contexto: { finding_id?, adicional_message_id?, aviso_id?, foto?, notas? } points to
 * rows of the state. acciones_permitidas: names in ACTIONS; the torre offers only those.
 */
export async function llamar({ to_actor_id, motivo, contexto = {}, acciones_permitidas = [], transporte = "webrtc", ensayo = false, to_number = null } = {}, store = boundStore) {
  if (!store) throw new Error("llamar() necesita el store: pásalo o llama a bindStore() al partir");
  const state = store.snapshot();
  const to = state.actors.find((a) => a.id === to_actor_id);
  if (!to) throw new CallError(400, "Falta a quién llamar (to_actor_id)");
  if (!motivo) throw new CallError(400, "Falta el motivo de la llamada");
  const unknown = acciones_permitidas.filter((a) => !ACTIONS[a]);
  if (unknown.length) throw new CallError(400, `Acciones desconocidas: ${unknown.join(", ")}`);
  const transport = TRANSPORTS[transporte];
  if (!transport) throw new CallError(400, `Transporte desconocido: ${transporte}`);
  if (!transport.ready()) throw new CallError(409, `El transporte ${transporte} no está habilitado en este servidor`);

  if (transporte === "telefono") {
    const destination = phoneDestination(to);
    if (!destination || (to_number && to_number !== destination)) {
      throw new CallError(403, "Destino telefónico no autorizado");
    }
    to_number = destination;
  }
  if (acciones_permitidas.includes("registrar_adicional") && to.role !== "jefe_de_obra") {
    throw new CallError(403, "Solo el jefe de obra puede registrar un adicional por llamada");
  }
  const ctx = await readContext(state, contexto);
  // Facts the calling piece guarantees, e.g. D6: "si a las 13:00 el protocolo sigue pendiente, la torre vuelve a llamar".
  const notes = Array.isArray(contexto.notas) ? contexto.notas.filter((n) => typeof n === "string" && n.trim()) : [];
  const f = facts(ctx);
  const offers = Object.fromEntries(acciones_permitidas.map((a) => [a, ACTIONS[a].offer(ctx)]).filter(([, o]) => o));
  const decisions = Object.keys(offers).filter((a) => ACTIONS[a].decision);
  if (!decisions.length) throw new CallError(400, "Ninguna acción permitida aplica a este contexto");
  const yes = decisions.find((a) => a !== "descartar") || null;
  const no = decisions.includes("descartar") ? "descartar" : null;
  const pregunta = offers[yes]?.pregunta || "¿Lo dejo así?";
  const obra = state.meta.obra?.name || "la obra";
  const rol = ROLE_LABEL[to.role] || to.role_label || "";
  motivo = spokenMotivo(motivo);
  const apertura = [
    `Hola, ${firstName(to)}, te habla la torre de control de ${obra}.`,
    `Te llamo por ${motivo}${f.principal ? `: ${f.principal}` : ""}.`, f.propuesta, pregunta,
  ].filter(Boolean).join(" ");

  const queued = transporte === "webrtc" && store.all("llamadas").some(c =>
    c.transporte === "webrtc" && ACTIVE.includes(c.status));
  const simulado = transporte === "webrtc" && (Boolean(ensayo) || !realCallReady());
  const button = (a) => a && { tool: a, args: offers[a].args, label: offers[a].boton, dice: offers[a].dice, nota: offers[a].nota || null };
  const call = store.insert("llamadas", {
    to_id: to.id, to_nombre: to.name, to_rol: rol, motivo, contexto: storedContext(contexto, ctx), acciones: Object.keys(offers),
    transporte, simulado, status: queued ? "en_espera" : "sonando", opening: apertura, foto: ctx.foto, foto_visible: ctx.foto,
    hechos: { chip: f.chip, title: f.title, big: f.big, small: f.small, evidence: f.evidence },
    variables: {
      obra, destinatario: `${to.name}${rol ? `, ${rol}` : ""}`, motivo, apertura, pregunta,
      hechos: [...f.lines, ...notes].map((l) => `- ${l}`).join("\n") || "- Sin hechos registrados.",
      acciones: Object.values(offers).map((o) => `- ${o.describe}`).join("\n"),
    },
    botones: { si: button(yes), no: button(no) },
    transcript: [], decisiones: [], outcome: null, started_at: queued ? null : store.now(), ended_at: null,
  });
  if (ctx.aviso) store.update("avisos", ctx.aviso.id, { llamada_id: call.id });
  if (transporte === "telefono") {
    try {
      const started = await transport.start(call, { to_number });
      store.update("llamadas", call.id, { transport_ref: started });
    } catch (err) {
      store.update("llamadas", call.id, { status: "terminada", ended_at: store.now() });
      throw err;
    }
  }
  return { llamada_id: call.id, transporte, simulado };
}

export function endWebCall(store, call) {
  const ended = store.update("llamadas", call.id, { status: "terminada", ended_at: store.now() });
  const next = store.all("llamadas").find(c => c.transporte === "webrtc" && c.status === "en_espera");
  if (next) store.update("llamadas", next.id, { status: "sonando", started_at: store.now() });
  return ended;
}

/** Runs one client tool of a call. Rejects tools that are unknown or not allowed in this call. */
export async function dispatch(callId, tool, args = {}, store = boundStore) {
  const call = store.get("llamadas", callId);
  if (!call) throw new CallError(404, "No existe esa llamada");
  if (call.transporte !== "webrtc" || call.status !== "en_curso") fail(409, "La llamada web debe estar contestada");
  if (!ACTIONS[tool]) throw new CallError(400, `Herramienta desconocida: ${tool}`);
  if (!call.acciones.includes(tool)) throw new CallError(403, `La acción ${tool} no está permitida en esta llamada`);
  const isDecision = ACTIONS[tool].decision;
  if (isDecision && call.outcome) throw new CallError(409, "Esta llamada ya tiene una decisión");
  const { result, outcome } = await ACTIONS[tool].run(store, call, args || {});
  const fresh = store.get("llamadas", callId);
  store.update("llamadas", callId, {
    decisiones: [...fresh.decisiones, { tool, args, result, at: new Date().toISOString() }],
    ...(outcome ? { outcome } : {}),
  });
  return { result, outcome: outcome || null };
}
