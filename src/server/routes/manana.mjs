// D1.a: review tomorrow before committing. Runs the rules, keeps the cards in `findings` and
// sends the WhatsApp the oficina técnica approves into the simulated chat of its responsable.
import { readFileSync } from "node:fs";
import { readMessage } from "../../lectura/texto.mjs";
import { LlmUnavailable } from "../../lectura/llm.mjs";

const RULES_URL = new URL("../../auditoria/reglas.mjs", import.meta.url);
const EXAMPLE_CARDS = new URL("../../contrato/ejemplos/cartas.json", import.meta.url);
const VERDICTS = ["descartada", "resuelta"];

export function auditInput(state) {
  return {
    items: state.program_items.length ? state.program_items : state.program_reference,
    constraints: state.constraints,
    workers: state.workers,
    // Until the message reading normalizes the group chat, its raw messages count as updates.
    updates: [
      ...state.site_updates,
      ...state.messages.filter(
        (m) => m.chat_id === "grupo" && !state.site_updates.some((u) => u.message_id === m.id),
      ),
    ],
    commitments: state.commitments || [],
    fronts: state.fronts,
    actors: state.actors,
    today: state.meta.date,
    tomorrow: state.meta.tomorrow,
  };
}

// Without auditoria/reglas.mjs the hand-written example cards stand in, flagged `simulado` so the
// screen says so.
export async function reviewTomorrow(input) {
  let rules;
  try {
    rules = await import(RULES_URL.href);
  } catch (err) {
    if (err.code !== "ERR_MODULE_NOT_FOUND" || !String(err.message).includes("reglas.mjs")) throw err;
    return { cards: JSON.parse(readFileSync(EXAMPLE_CARDS, "utf8")), simulado: true };
  }
  if (typeof rules.reviewTomorrow !== "function") throw new Error("auditoria/reglas.mjs no exporta reviewTomorrow");
  return { cards: await rules.reviewTomorrow(input), simulado: false };
}

const SITE_DAY = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Santiago" });

// The reader turns today's group photos into novedades (frente, partida, what they show) from its cache.
// A photo without a stored reading stays out of the review instead of stopping it.
async function readTodaysPhotos(state) {
  const read = [];
  for (const message of state.messages) {
    if (message.chat_id !== "grupo" || !message.photo) continue;
    if (SITE_DAY.format(new Date(message.at)) !== state.meta.date) continue;
    if (state.site_updates.some((update) => update.message_id === message.id)) continue;
    try {
      read.push(...await readMessage({ message, state }));
    } catch (err) {
      if (!(err instanceof LlmUnavailable)) throw err;
      console.warn(`Foto ${message.id} sin lectura: ${err.message}`);
    }
  }
  return read;
}

// What the header counts and what the review crossed, from the same cards the deck shows.
const countBy = (cards) => Object.fromEntries(["en_riesgo", "confirmar", "depende", "listo"]
  .map((status) => [status, cards.filter((card) => card.status === status).length]));

export async function runAudit(store) {
  const snapshot = store.snapshot();
  const state = { ...snapshot, site_updates: [...snapshot.site_updates, ...await readTodaysPhotos(snapshot)] };
  const input = auditInput(state);
  const { cards, simulado } = await reviewTomorrow(input);
  const tomorrow = input.tomorrow;
  // Sends and decisions made while the photos were being read are in the store, not in the
  // snapshot taken above; merge the audit into the current state so the replace keeps them.
  const now = store.snapshot();
  // A card the oficina técnica already handled keeps its state and history when the audit runs again.
  const handled = new Map(now.findings.filter((f) => f.date === tomorrow && f.state !== "pendiente").map((f) => [f.id, f]));
  const fresh = cards.map((c) => {
    const old = handled.get(c.id);
    return { ...c, date: tomorrow, simulado, state: old?.state || c.state || "pendiente", history: old?.history || c.history || [],
      ...(old?.decision ? { decision: old.decision } : {}) };
  });
  const ids = new Set(fresh.map((c) => c.id));
  const kept = now.findings.filter((f) => f.date !== tomorrow && !ids.has(f.id));
  const readUpdates = state.site_updates.filter((u) => !now.site_updates.some((x) => x.id === u.id));
  store.replace({
    ...now,
    site_updates: [...now.site_updates, ...readUpdates],
    findings: [...kept, ...fresh],
    meta: { ...now.meta, audit: { tomorrow, simulado, ran_at: now.meta.now, counts: countBy(fresh), read: {
      items: fresh.length, constraints: input.constraints.length, workers: input.workers.length,
      messages: now.messages.filter((m) => m.chat_id === "grupo" && SITE_DAY.format(new Date(m.at)) === input.today).length,
    } } },
  });
  return { simulado, cards: fresh };
}

export function sendAction(store, card, text) {
  const meta = store.meta();
  const to = store.get("actors", card.action.to_id);
  const message = store.insert("messages", {
    chat_id: card.action.to_id, from_id: meta.owner_id, text, photo: null, audio: null, buttons: [],
    reply_to: null, at: meta.now, status: "delivered", finding_id: card.id,
  });
  const custom = text !== card.action.text;
  const finding = store.update("findings", card.id, {
    state: "whatsapp_enviado",
    history: [...card.history, {
      at: meta.now, text: `${custom ? "Otra opción" : "WhatsApp"} a ${to?.name || "su responsable"}: ${text}`,
    }],
  });
  return { finding, message };
}

export function decideFinding(store, card, { verdict, note, by = store.meta().owner_id }) {
  const at = store.now();
  return store.update("findings", card.id, {
    state: verdict,
    decision: { by, at, verdict, note },
    history: [...(card.history || []), { at, text: `${verdict === "descartada" ? "Descartada" : "Resuelta"}${note ? `: ${note}` : ""}` }],
  });
}

export const routes = [
  {
    // Read-only feed of the cards for other screens (the recorrido's Gantt tab shows them as avisos).
    method: "GET", path: "/api/findings",
    handler: (req, res, ctx) => ctx.send(200, { findings: ctx.store.snapshot().findings || [] }),
  },
  {
    method: "POST", path: "/api/audit",
    handler: async (req, res, ctx) => ctx.send(200, await runAudit(ctx.store)),
  },
  {
    method: "POST", path: "/api/findings/:id/action",
    handler: (req, res, ctx) => {
      const card = ctx.store.get("findings", ctx.params.id);
      if (!card) return ctx.send(404, { error: "No existe esa carta" });
      if (card.status === "depende" || !card.action) return ctx.send(409, { error: "Esta carta depende de otra: se resuelve desde esa" });
      if (card.state !== "pendiente") return ctx.send(409, { error: "Esta carta ya se cerró" });
      const text = typeof ctx.body?.text === "string" && ctx.body.text.trim() ? ctx.body.text.trim() : card.action.text;
      ctx.send(200, sendAction(ctx.store, card, text));
    },
  },
  {
    method: "POST", path: "/api/findings/:id/decision",
    handler: (req, res, ctx) => {
      const card = ctx.store.get("findings", ctx.params.id);
      if (!card) return ctx.send(404, { error: "No existe esa carta" });
      const { verdict } = ctx.body || {};
      const note = typeof ctx.body?.note === "string" ? ctx.body.note.trim() : "";
      if (!VERDICTS.includes(verdict)) return ctx.send(400, { error: "verdict debe ser descartada o resuelta" });
      if (verdict === "descartada" && !note) return ctx.send(400, { error: "Para descartar, escribe una nota" });
      ctx.send(200, { finding: decideFinding(ctx.store, card, { verdict, note }) });
    },
  },
];
