// Reads free Chilean text (chat, audio transcript, call answer) into novedades, and proposes the
// causa de no cumplimiento of a partida from its evidence.
import { ask, hashKey } from "./llm.mjs";
import { contextBlock, readPhoto } from "./fotos.mjs";

export const ROLES = ["avance", "material", "problema", "promesa", "adicional", "contexto", "respuesta"];
export const INTENTS = [
  "confirma", "confirma_parcial", "no_viene", "reprograma", "compromete_liberacion",
  "libera_restriccion", "problema", "pregunta",
];
// Simplified from IMPERA and Sabbatino (U. de Chile, 2011); see prototipo/contrato-de-datos.md.
export const CAUSES = [
  "mano de obra", "materiales", "equipos y herramientas", "prerrequisito", "falta de cancha",
  "condiciones", "información", "clima", "programación",
];

const TEXT_SYSTEM = `Eres el lector de mensajes de la torre de control de una obra de terminaciones en Chile.
Te llega un mensaje de una persona de la obra (WhatsApp, nota de voz transcrita o respuesta en una
llamada), escrito como se habla en obra en Chile: corto, con chilenismos, emojis y sin puntuación.
Conviértelo en novedades para la oficina técnica. Un mensaje puede traer cero, una o varias novedades.

role de cada novedad:
- "avance": trabajo hecho o en curso de una partida.
- "material": material que llegó, falta o viene en camino.
- "problema": algo impide o atrasa una partida (falta material, gente, plano, permiso, frente ocupado).
- "promesa": la persona se compromete a algo para después (hora, día, cantidad de gente).
- "adicional": trabajo no previsto en la partida que consumió horas de la cuadrilla (rehacer, reparar
  daño de otro, corregir material defectuoso). Va con extra = { people, hours }.
- "respuesta": contesta una pregunta pendiente del agente y no trae otra novedad.
- "contexto": saludo, conversación o algo sin efecto en el programa.
Si el mensaje trae un problema y una promesa (por ejemplo "faltaron cajas, mañana las compro"), la
novedad principal es el problema; la promesa queda dicha en what_happened.

front_id e item_id: del contexto, o null si el mensaje no permite saberlo. No inventes.
useful_for_decisions: true si cambia algo para programar, comprar o avisar; false para saludos y charla.
extra (solo en "adicional"; si no, null): people = personas que trabajaron, hours = horas por persona.
Si dicen "toda la tarde" o "todo el día" sin hora de término, la jornada termina a las 18:00. Si no se
puede saber, usa null en ese campo.
what_happened: una frase corta en español, sin ids, con las palabras de obra.

Preguntas pendientes: si el agente le hizo preguntas a esta persona y espera respuesta, todo mensaje
de la persona en ese chat es su respuesta, aunque cambie de tema, pregunte otra cosa o hable del
clima. Agrega en answers una entrada por cada pregunta que contesta; si no contesta ninguna en
particular, asígnala a la pregunta más relacionada (o a la primera). Con preguntas pendientes,
answers nunca queda vacío. Cada entrada lleva:
- intent, uno de:
  - "confirma": va como estaba planificado; incluye "ok", "dale", 👍, "vamos con todo" y llegar con la
    cuadrilla completa aunque sea un poco más tarde de lo planificado.
  - "confirma_parcial": viene, pero con menos gente que la planificada o desde una hora bastante más
    tarde por otra causa (otra obra, otro trámite).
  - "no_viene": no viene o no puede, sin proponer otro día.
  - "reprograma": propone otro día u hora para la partida, o la suspende por clima.
  - "compromete_liberacion": se compromete a liberar una restricción más adelante (firmar, comprar,
    traer material, que algo llegue tal día).
  - "libera_restriccion": dice que la restricción ya quedó liberada (ya está firmado, ya llegó).
  - "problema": avisa un problema que impide hacer la partida, sin decir si viene o no.
  - "pregunta": responde con una pregunta, sea o no sobre lo que se le preguntó.
  La intención sale de lo que la persona dice que va a pasar, aunque hable de otra partida que la de la
  pregunta. "pregunta" se usa solo si el mensaje pregunta algo.
- text: la respuesta resumida en una frase.
- people (número o null), time ("HH:MM" o null) y date (texto como "mañana", "jueves" o null).
Si no hay preguntas pendientes, answers = []. Si el mensaje es solo la respuesta, usa role "respuesta"
(o el role de lo que cuenta, si trae una novedad propia) y pon ahí las answers.`;

const ANSWER = {
  type: "object",
  additionalProperties: false,
  required: ["finding_id", "intent", "text", "people", "time", "date"],
  properties: {
    finding_id: { type: "string" },
    intent: { type: "string", enum: INTENTS },
    text: { type: "string" },
    people: { type: ["number", "null"] },
    time: { type: ["string", "null"] },
    date: { type: ["string", "null"] },
  },
};

const TEXT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["updates"],
  properties: {
    updates: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["role", "front_id", "item_id", "what_happened", "useful_for_decisions", "confidence", "extra", "answers"],
        properties: {
          role: { type: "string", enum: ROLES },
          front_id: { type: ["string", "null"] },
          item_id: { type: ["string", "null"] },
          what_happened: { type: "string" },
          useful_for_decisions: { type: "boolean" },
          confidence: { type: "number" },
          extra: {
            anyOf: [
              {
                type: "object",
                additionalProperties: false,
                required: ["people", "hours"],
                properties: { people: { type: ["number", "null"] }, hours: { type: ["number", "null"] } },
              },
              { type: "null" },
            ],
          },
          answers: { type: "array", items: ANSWER },
        },
      },
    },
  },
};

/**
 * @param {{ text: string, author?: object, fronts: object[], items: object[],
 *   pending_questions?: { finding_id: string, text: string, item_id?: string }[], at?: string }} input
 */
export async function readText({ text, author = null, fronts, items, pending_questions = [], at = null }) {
  const pending = pending_questions.length
    ? pending_questions.map((q) => `- ${q.finding_id}${q.item_id ? ` (partida ${q.item_id})` : ""}: ${q.text}`).join("\n")
    : "(ninguna)";
  const prompt = [
    contextBlock({ fronts, items, author, at }),
    `Preguntas pendientes del agente a esta persona:\n${pending}`,
    `Mensaje:\n"""${text}"""`,
  ].join("\n\n");
  const answer = await ask({
    system: TEXT_SYSTEM, prompt, schema: TEXT_SCHEMA,
    cacheKey: `texto-${hashKey(TEXT_SYSTEM, TEXT_SCHEMA, text, author?.id, at, pending_questions)}`,
  });
  const frontIds = new Set(fronts.map((f) => f.id));
  const itemIds = new Set(items.map((i) => i.id));
  const findingIds = new Set(pending_questions.map((q) => q.finding_id));
  return answer.updates.map((u) => ({
    role: u.role,
    front_id: frontIds.has(u.front_id) ? u.front_id : null,
    item_id: itemIds.has(u.item_id) ? u.item_id : null,
    what_happened: u.what_happened,
    useful_for_decisions: u.useful_for_decisions,
    confidence: Math.max(0, Math.min(1, Number(u.confidence) || 0)),
    extra: u.role === "adicional" ? withHh(u.extra) : null,
    answers: (u.answers || []).filter((a) => findingIds.has(a.finding_id)),
  }));
}

function withHh(extra) {
  if (!extra) return { people: null, hours: null, hh: null };
  const { people, hours } = extra;
  return { people, hours, hh: people != null && hours != null ? people * hours : null };
}

const CAUSE_SYSTEM = `Eres la oficina técnica de una obra en Chile cerrando el plan semanal (Last Planner).
Una partida no se cumplió. Con la evidencia, propone la causa de no cumplimiento, una de:
- "mano de obra": faltó gente o no llegó la cuadrilla completa.
- "materiales": faltó o llegó malo un material.
- "equipos y herramientas": faltó o falló un equipo o una herramienta (betonera, andamio, taladro).
- "prerrequisito": la partida anterior no terminó.
- "falta de cancha": el frente estaba ocupado por otra cuadrilla o no estaba disponible.
- "condiciones": faltó un permiso, un protocolo firmado o una recepción (ITO, calidad).
- "información": faltó un plano, una definición o se trabajó con información equivocada.
- "clima": lluvia, viento o calor impidieron trabajar.
- "programación": se cambió la prioridad o el orden del trabajo (mandante, jefe de obra).
Elige la causa raíz que la oficina técnica puede gestionar. reason: una frase en español, sin ids.`;

const CAUSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["category", "reason"],
  properties: { category: { type: "string", enum: CAUSES }, reason: { type: "string" } },
};

/** @param {{ item?: object|null, evidence: ({ text: string }|string)[] }} input */
export async function proposeCause({ item = null, evidence }) {
  const lines = evidence.map((e) => `- ${typeof e === "string" ? e : e.text}`).join("\n");
  const prompt = `${item ? `Partida: ${item.name}${item.front_id ? ` (frente ${item.front_id})` : ""}.` : "Partida: sin dato."}\nEvidencia:\n${lines}`;
  const answer = await ask({
    system: CAUSE_SYSTEM, prompt, schema: CAUSE_SCHEMA,
    cacheKey: `causa-${hashKey(CAUSE_SYSTEM, CAUSE_SCHEMA, item?.id ?? null, lines)}`,
  });
  if (!CAUSES.includes(answer.category)) throw new Error(`Causa fuera de la lista: ${answer.category}`);
  return { category: answer.category, reason: answer.reason };
}

/** The programa the readers see: the inferred one when it exists, else the reference. */
export function programFor(state) {
  return state.program_items?.length ? state.program_items : state.program_reference || [];
}

/** Questions the agent is waiting on from an actor: chased findings of that actor's partidas. */
export function pendingQuestionsFor(state, actorId) {
  const items = programFor(state);
  return (state.findings || [])
    .filter((f) => f.state === "persiguiendo")
    .filter((f) => items.find((i) => i.id === f.item_id)?.foreman_id === actorId)
    .map((f) => ({ finding_id: f.id, item_id: f.item_id, text: f.actions?.at(-1)?.text || f.title }));
}

/** Reads one stored message into site_updates rows (see src/CONTRACT.md). */
export async function readMessage({ message, state }) {
  const fronts = state.fronts;
  const items = programFor(state);
  const author = state.actors.find((a) => a.id === message.from_id) || null;
  const base = {
    author_id: message.from_id, occurred_at: message.at, received_at: message.at, message_id: message.id,
  };
  if (message.photo) {
    const r = await readPhoto({ file: message.photo, fronts, items, author, at: message.at, text: message.text || "" });
    return [{
      id: `U-${message.id}`, source: "whatsapp", source_kind: "seen", ...pick(r), role: r.role,
      useful_for_decisions: r.role !== "contexto", ...base,
      raw: { ...(message.text ? { text: message.text } : {}), photo: message.photo },
      confidence: r.confidence, question: r.question, extra: null,
    }];
  }
  const heard = Boolean(message.audio?.transcript);
  const text = heard ? message.audio.transcript : message.text;
  const updates = await readText({
    text, author, fronts, items, at: message.at, pending_questions: pendingQuestionsFor(state, message.from_id),
  });
  return updates.map((u, n) => ({
    id: n === 0 ? `U-${message.id}` : `U-${message.id}-${n + 1}`,
    source: heard ? "audio" : "whatsapp", source_kind: heard ? "heard" : "entered",
    ...pick(u), role: u.role, useful_for_decisions: u.useful_for_decisions, ...base,
    raw: heard ? { audio: text } : { text },
    confidence: u.confidence, question: null, extra: u.extra, answers: u.answers,
  }));
}

function pick(r) {
  return { front_id: r.front_id, item_id: r.item_id, what_happened: r.what_happened };
}
