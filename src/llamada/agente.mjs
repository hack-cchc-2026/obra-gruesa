// ElevenLabs side of the llamadas: the agent config, the API calls (agent upsert, WebRTC token,
// outbound phone call) and the reading of a posible adicional from the state. The API key stays
// on the server; the browser only gets a conversation token. Endpoints: src/llamada/README.md.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readMessage } from "../lectura/texto.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const CONFIG = JSON.parse(readFileSync(join(HERE, "agente.json"), "utf8"));
export const IDS_FILE = join(HERE, "..", ".data", "elevenlabs.json");
const TIMEOUT_MS = 8000;
const TZ = "America/Santiago";

const chileDate = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));
const decimal = (n) => String(n).replace(".", ",");
export const firstName = (actor) => actor?.name?.split(" ")[0] || "el capataz";
export const lowerFirst = (t) => (t ? t[0].toLowerCase() + t.slice(1) : t);
export const sentence = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

/**
 * Reads a posible adicional from the lectura of today's messages: the one of `message_id`, or the
 * first of the day. Returns null when there is none with its HH.
 */
export async function findAdicional(state, { message_id = null } = {}) {
  const today = state.meta.date;
  const todays = state.messages.filter((m) => m.chat_id === "grupo" && chileDate(m.at) === today);
  const readings = [];
  for (const message of todays) {
    for (const u of await readMessage({ message, state })) readings.push({ message, u });
  }
  const hit = readings.find(({ message: m, u }) =>
    u.role === "adicional" && u.extra?.hh != null && (!message_id || m.id === message_id));
  if (!hit) return null;
  const { message, u } = hit;
  const author = state.actors.find((a) => a.id === message.from_id) || null;
  const item = [...(state.program_items || []), ...(state.program_reference || [])].find((i) => i.id === u.item_id) || null;
  const front = state.fronts.find((f) => f.id === u.front_id) || null;
  const sameWork = readings.filter(({ message: m, u: r }) =>
    m.id !== message.id && m.from_id === message.from_id && r.item_id && r.item_id === u.item_id);
  const present = state.workers.filter((w) => w.foreman_id === message.from_id && w.days?.[today] === "P");

  const evidence = [
    { kind: "audio", ref: message.id, label: `Audio de ${firstName(author)}, ${message.audio?.seconds ?? "?"} s`, text: `Audio de ${author?.name || "la cuadrilla"} (${message.audio?.seconds ?? "?"} s): "${message.audio?.transcript || message.text}"` },
    ...sameWork.map(({ message: m }) => ({ kind: "mensaje", ref: m.id, label: `Mensaje: "${m.text}"`, text: `Mensaje de ${author?.name || "la cuadrilla"}: "${m.text}"` })),
    ...(present.length ? [{ kind: "tarja", ref: present.map((w) => w.id), label: `Tarja: ${present.length} presentes`, text: `Tarja de hoy: ${present.map((w) => w.name).join(" y ")}, presentes` }] : []),
  ];
  const spoken = [
    `el audio de ${firstName(author)}`,
    ...(sameWork.length ? [sameWork.length === 1 ? "su mensaje de avance" : "sus mensajes de avance"] : []),
    ...(present.length ? ["la tarja de hoy"] : []),
  ];
  const respaldo = String(state.meta.next_respaldo ?? 1).padStart(2, "0");

  return {
    message_id: message.id, item_id: u.item_id, front_id: u.front_id, author_id: message.from_id,
    people: u.extra.people, hours: u.extra.hours, hh: u.extra.hh, motivo: u.what_happened, evidence,
    respaldo,
    facts: {
      chip: "Posible adicional · hoy", title: item?.name || "partida sin nombre",
      big: `${decimal(u.extra.hh)} HH`, small: `${u.extra.people} personas × ${decimal(u.extra.hours)} h`,
    },
    partida: item?.name || "partida sin nombre",
    frente: front?.name || "frente sin nombre",
    evidencia_dicha: spoken.length > 1 ? `${spoken.slice(0, -1).join(", ")} y ${spoken.at(-1)}` : spoken[0],
  };
}


// --- ElevenLabs -------------------------------------------------------------------------------

const apiBase = () => process.env.ELEVENLABS_API_BASE || "https://api.elevenlabs.io";

function savedIds() {
  return existsSync(IDS_FILE) ? JSON.parse(readFileSync(IDS_FILE, "utf8")) : {};
}

/** Whether the real call can run. Never returns the key itself. */
export function realCallReady() {
  return Boolean(process.env.ELEVENLABS_API_KEY && agentId());
}

/** The phone transport needs a number imported in ElevenLabs (Twilio or SIP trunk). */
export function phoneReady() {
  return Boolean(realCallReady() && process.env.ELEVENLABS_PHONE_NUMBER_ID);
}

export function phoneDestination(actor) {
  const number = process.env[`LLAMADA_NUMBER_${actor.id}`];
  return /^\+[1-9]\d{7,14}$/.test(number) ? number : null;
}

export const agentId = () => process.env.ELEVENLABS_AGENT_ID || savedIds().agent_id || null;

export class ElevenLabsError extends Error {}

async function api(method, path, body) {
  let res;
  try {
    res = await fetch(apiBase() + path, {
      method,
      headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new ElevenLabsError(err.name === "TimeoutError" ? "ElevenLabs no respondió en 8 s" : "No hay conexión con ElevenLabs");
  }
  // The upstream body is never forwarded: error details may echo request headers.
  if (!res.ok) throw new ElevenLabsError(`ElevenLabs respondió ${res.status} en ${method} ${path.split("?")[0]}`);
  return res.json();
}

/** A WebRTC conversation token for the browser (GET /v1/convai/conversation/token). */
export async function conversationToken() {
  const { token } = await api("GET", `/v1/convai/conversation/token?agent_id=${encodeURIComponent(agentId())}`);
  if (!token) throw new ElevenLabsError("ElevenLabs no devolvió el token");
  return token;
}

/** Dials a real phone number (POST /v1/convai/twilio/outbound-call). */
export async function outboundCall({ to_number, dynamic_variables }) {
  return api("POST", "/v1/convai/twilio/outbound-call", {
    agent_id: agentId(),
    agent_phone_number_id: process.env.ELEVENLABS_PHONE_NUMBER_ID,
    to_number,
    conversation_initiation_client_data: { dynamic_variables },
  });
}

function agentBody(toolIds) {
  const placeholders = {
    obra: "Obra Clorinda", destinatario: "Andrés Soto, jefe de obra", motivo: "una prueba",
    apertura: "Hola, te habla la torre de control.", hechos: "- Sin hechos: es una prueba.",
    acciones: "- descartar(nota): no hacer nada.", pregunta: "¿Lo dejo así?",
  };
  return {
    name: CONFIG.name,
    tags: ["obra-gruesa", "hack-cchc-2026"],
    conversation_config: {
      agent: {
        first_message: CONFIG.first_message,
        language: CONFIG.language,
        dynamic_variables: { dynamic_variable_placeholders: placeholders },
        prompt: {
          prompt: CONFIG.prompt,
          llm: CONFIG.llm,
          tool_ids: toolIds,
          built_in_tools: { end_call: { name: "end_call", description: "", params: { system_tool_type: "end_call" } } },
        },
      },
      tts: { model_id: CONFIG.tts.model_id, ...(CONFIG.tts.voice_id ? { voice_id: CONFIG.tts.voice_id } : {}) },
      conversation: {
        max_duration_seconds: CONFIG.max_duration_seconds,
        client_events: ["audio", "interruption", "user_transcript", "agent_response", "client_tool_call"],
      },
    },
  };
}

/**
 * Creates the client tools and the agent, or updates them when src/.data/elevenlabs.json already
 * has their ids. Returns the ids (not secret) and saves them there.
 */
export async function upsertAgent() {
  if (!process.env.ELEVENLABS_API_KEY) throw new ElevenLabsError("Falta ELEVENLABS_API_KEY en src/.env");
  const ids = savedIds();
  const toolIds = { ...(ids.tool_ids || {}) };
  for (const t of CONFIG.tools) {
    const tool_config = { type: "client", name: t.name, description: t.description, expects_response: true, parameters: t.parameters };
    if (toolIds[t.name]) await api("PATCH", `/v1/convai/tools/${toolIds[t.name]}`, { tool_config });
    else toolIds[t.name] = (await api("POST", "/v1/convai/tools", { tool_config })).id;
  }
  const body = agentBody(Object.values(toolIds));
  const existing = process.env.ELEVENLABS_AGENT_ID || ids.agent_id;
  const agent_id = existing
    ? (await api("PATCH", `/v1/convai/agents/${existing}`, body)).agent_id
    : (await api("POST", "/v1/convai/agents/create", body)).agent_id;
  const next = { agent_id, tool_ids: toolIds };
  mkdirSync(dirname(IDS_FILE), { recursive: true });
  writeFileSync(IDS_FILE, JSON.stringify(next, null, 2));
  return next;
}
