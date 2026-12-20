// The phone side of the llamadas: configures ElevenLabs to dial a real cell phone through a SIP
// trunk (secret, webhook tools, phone agent, imported number), lets people call the torre's number,
// and follows a phone call by polling its conversation, since live monitoring over WebSocket is
// Enterprise only. Endpoints: README.md.
import { CONFIG, ElevenLabsError, IDS_FILE, agentBody, api, getConversation, saveIds, savedIds } from "./agente.mjs";

const SECRET_NAME = "torre_webhook_token";
const TRANSPORTS = ["auto", "udp", "tcp", "tls"];
const ENCRYPTION = ["disabled", "allowed", "required"];
const E164 = /^\+[1-9]\d{7,14}$/;

export const webhookUrl = (publicUrl, tool) => `${publicUrl.replace(/\/+$/, "")}/api/llamadas/telefono/${tool}`;

/** The webhook twin of a client tool of agente.json: same name and arguments, plus llamada_id. */
export function webhookTool(tool, { publicUrl, secretId }) {
  const properties = Object.fromEntries(Object.entries(tool.parameters.properties || {})
    .map(([name, p]) => [name, { type: p.type, description: p.description }]));
  return {
    type: "webhook",
    name: tool.name,
    description: tool.description,
    response_timeout_secs: 20,
    api_schema: {
      url: webhookUrl(publicUrl, tool.name),
      method: "POST",
      request_headers: { "x-torre-token": { secret_id: secretId } },
      request_body_schema: {
        type: "object",
        required: [...(tool.parameters.required || []), "llamada_id"],
        properties: { ...properties, llamada_id: { type: "string", dynamic_variable: "llamada_id" } },
      },
    },
  };
}

/** Reads and checks the variables of the phone setup. Throws one message listing everything missing. */
export function phoneSettings(env = process.env) {
  const provider = env.ELEVENLABS_PHONE_PROVIDER || "sip_trunk";
  const required = ["ELEVENLABS_API_KEY", "LLAMADA_PUBLIC_URL", "LLAMADA_WEBHOOK_TOKEN",
    ...(provider === "sip_trunk" ? ["SIP_TRUNK_ADDRESS", "SIP_TRUNK_USERNAME", "SIP_TRUNK_PASSWORD", "SIP_TRUNK_NUMBER"] : ["ELEVENLABS_PHONE_NUMBER_ID"])];
  const problems = required.filter((name) => !env[name]).map((name) => `falta ${name}`);
  if (env.LLAMADA_PUBLIC_URL && !/^https:\/\/[^/\s]+/.test(env.LLAMADA_PUBLIC_URL)) problems.push("LLAMADA_PUBLIC_URL debe partir con https://");
  if (env.LLAMADA_WEBHOOK_TOKEN && env.LLAMADA_WEBHOOK_TOKEN.length < 24) problems.push("LLAMADA_WEBHOOK_TOKEN debe tener al menos 24 caracteres");
  if (provider === "sip_trunk" && env.SIP_TRUNK_NUMBER && !E164.test(env.SIP_TRUNK_NUMBER)) problems.push("SIP_TRUNK_NUMBER debe ir en formato E.164, como +56229999999");
  const transport = env.SIP_TRUNK_TRANSPORT || "tcp";
  const encryption = env.SIP_TRUNK_MEDIA_ENCRYPTION || "allowed";
  if (!TRANSPORTS.includes(transport)) problems.push(`SIP_TRUNK_TRANSPORT debe ser ${TRANSPORTS.join(", ")}`);
  if (!ENCRYPTION.includes(encryption)) problems.push(`SIP_TRUNK_MEDIA_ENCRYPTION debe ser ${ENCRYPTION.join(", ")}`);
  if (Boolean(env.SIP_TRUNK_INBOUND_USERNAME) !== Boolean(env.SIP_TRUNK_INBOUND_PASSWORD)) problems.push("SIP_TRUNK_INBOUND_USERNAME y SIP_TRUNK_INBOUND_PASSWORD van juntos o ninguno");
  if (!["sip_trunk", "twilio"].includes(provider)) problems.push("ELEVENLABS_PHONE_PROVIDER debe ser sip_trunk o twilio");
  if (problems.length) throw new ElevenLabsError(`No se puede configurar el teléfono: ${problems.join("; ")}.`);
  return {
    provider,
    publicUrl: env.LLAMADA_PUBLIC_URL.replace(/\/+$/, ""),
    token: env.LLAMADA_WEBHOOK_TOKEN,
    phoneNumberId: env.ELEVENLABS_PHONE_NUMBER_ID || null,
    trunk: provider === "sip_trunk" ? {
      number: env.SIP_TRUNK_NUMBER,
      outbound_trunk_config: {
        address: env.SIP_TRUNK_ADDRESS.replace(/^sips?:/i, ""),
        transport,
        media_encryption: encryption,
        credentials: { username: env.SIP_TRUNK_USERNAME, password: env.SIP_TRUNK_PASSWORD },
      },
      inbound_trunk_config: {
        media_encryption: encryption,
        ...(env.SIP_TRUNK_INBOUND_USERNAME ? { credentials: { username: env.SIP_TRUNK_INBOUND_USERNAME, password: env.SIP_TRUNK_INBOUND_PASSWORD } } : {}),
      },
    } : null,
  };
}

/**
 * Creates or updates, in this order: the workspace secret with the webhook token, one webhook tool
 * per action, the phone agent and the imported SIP number (assigned to the phone agent). Saves the
 * ids in the ids file without touching the ids of the WebRTC agent. Returns ids only.
 */
export async function configurePhone({ env = process.env, file = IDS_FILE } = {}) {
  const s = phoneSettings(env);
  const ids = savedIds(file);

  const secret = { name: SECRET_NAME, value: s.token };
  let secret_id = ids.secret_id;
  if (secret_id) await api("PATCH", `/v1/convai/secrets/${secret_id}`, { type: "update", ...secret });
  else secret_id = (await api("POST", "/v1/convai/secrets", { type: "new", ...secret })).secret_id;
  if (!secret_id) throw new ElevenLabsError("ElevenLabs no devolvió el id del secreto");
  saveIds({ secret_id }, file);

  const webhook_tool_ids = { ...(ids.webhook_tool_ids || {}) };
  for (const t of CONFIG.tools) {
    const tool_config = webhookTool(t, { publicUrl: s.publicUrl, secretId: secret_id });
    if (webhook_tool_ids[t.name]) await api("PATCH", `/v1/convai/tools/${webhook_tool_ids[t.name]}`, { tool_config });
    else webhook_tool_ids[t.name] = (await api("POST", "/v1/convai/tools", { tool_config })).id;
    saveIds({ webhook_tool_ids }, file);
  }

  const body = {
    ...agentBody(CONFIG.tools.map((t) => webhook_tool_ids[t.name]), { phone: true }),
    // Calls to the torre's number: ElevenLabs asks /inicio for the variables before answering.
    platform_settings: {
      overrides: { enable_conversation_initiation_client_data_from_webhook: true },
      workspace_overrides: {
        conversation_initiation_client_data_webhook: {
          url: webhookUrl(s.publicUrl, "inicio"), request_headers: { "x-torre-token": { secret_id } },
        },
      },
    },
  };
  const phone_agent_id = ids.phone_agent_id
    ? (await api("PATCH", `/v1/convai/agents/${ids.phone_agent_id}`, body)).agent_id || ids.phone_agent_id
    : (await api("POST", "/v1/convai/agents/create", body)).agent_id;
  if (!phone_agent_id) throw new ElevenLabsError("ElevenLabs no devolvió el id del agente telefónico");
  saveIds({ phone_agent_id }, file);

  const label = "Torre de control";
  let phone_number_id = s.phoneNumberId || ids.phone_number_id;
  if (s.provider === "twilio") {
    await api("PATCH", `/v1/convai/phone-numbers/${phone_number_id}`, { agent_id: phone_agent_id });
  } else if (phone_number_id) {
    await api("PATCH", `/v1/convai/phone-numbers/${phone_number_id}`, {
      agent_id: phone_agent_id, label, outbound_trunk_config: s.trunk.outbound_trunk_config, inbound_trunk_config: s.trunk.inbound_trunk_config,
    });
  } else {
    phone_number_id = (await api("POST", "/v1/convai/phone-numbers", {
      provider: "sip_trunk", phone_number: s.trunk.number, label, agent_id: phone_agent_id,
      outbound_trunk_config: s.trunk.outbound_trunk_config, inbound_trunk_config: s.trunk.inbound_trunk_config,
    })).phone_number_id;
    if (!phone_number_id) throw new ElevenLabsError("ElevenLabs no devolvió el id del número");
  }
  saveIds({ phone_number_id }, file);
  return { secret_id, webhook_tool_ids, phone_agent_id, phone_number_id, provider: s.provider };
}

// --- following a dialed call ---------------------------------------------------------------

const STATUS = { initiated: "sonando", "in-progress": "en_curso", done: "terminada", failed: "terminada" };
const LIVE = ["sonando", "en_curso"];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms).unref());

/** The patch a conversation read means for the call, or null when nothing changed. */
export function conversationPatch(call, conversation, { at, sceneNow }) {
  const patch = {};
  const status = STATUS[conversation?.status];
  if (status && status !== call.status) {
    patch.status = status;
    if (status === "terminada") patch.ended_at = sceneNow;
  }
  const lines = (conversation?.transcript || [])
    .filter((t) => typeof t.message === "string" && t.message.trim() && ["agent", "user"].includes(t.role))
    .map((t) => ({ who: t.role === "agent" ? "agente" : "persona", text: t.message.trim() }));
  if (lines.length > call.transcript.length) {
    patch.transcript = lines.map((l, i) => ({ ...l, at: call.transcript[i]?.at || at }));
  }
  const result = conversation?.metadata?.phone_call?.call_result;
  if (result && result !== call.call_result) patch.call_result = result;
  return Object.keys(patch).length ? patch : null;
}

/**
 * Polls the conversation of a phone call every 2 s until ElevenLabs says it ended, for at most
 * ~6 min. Copies status, transcript and call_result into the call. Read errors stay on the call
 * as seguimiento_error and the polling goes on.
 */
export async function followPhoneCall(store, callId, { fetchImpl = fetch, now = Date.now, sleep = wait, everyMs = 2000, maxMs = 6 * 60 * 1000 } = {}) {
  const until = now() + maxMs;
  for (;;) {
    await sleep(everyMs);
    const call = store.get("llamadas", callId);
    if (!call || !LIVE.includes(call.status)) return call;
    const conversationId = call.transport_ref?.conversation_id;
    if (!conversationId || now() >= until) {
      return store.update("llamadas", callId, {
        status: "terminada", ended_at: store.now(),
        seguimiento_error: conversationId ? "No se supo cómo terminó la llamada" : "ElevenLabs no entregó la conversación",
      });
    }
    try {
      const conversation = await getConversation(conversationId, { fetchImpl });
      const patch = conversationPatch(store.get("llamadas", callId), conversation, { at: new Date(now()).toISOString(), sceneNow: store.now() });
      if (patch) store.update("llamadas", callId, { ...patch, seguimiento_error: null });
    } catch (err) {
      if (!(err instanceof ElevenLabsError)) throw err;
      if (store.get("llamadas", callId).seguimiento_error !== err.message) store.update("llamadas", callId, { seguimiento_error: err.message });
    }
  }
}
