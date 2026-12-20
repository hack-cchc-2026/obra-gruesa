// What the server keeps when the OT accepts the program update (POST /api/plan/aceptar): the agent's
// plan, the OT's decisions on each card and the plan with those decisions applied, as the page shows it.
// The decisions come back in /api/estado, so a reload shows the same Gantt the OT accepted.

const DECISIONS = new Set(["aceptado", "rechazado", "por_revisar"]);
const CARD_ID = /^[A-Za-z0-9-]{1,64}$/;

/** cleanDecisions(raw) → { [card id]: "aceptado" | "rechazado" | "por_revisar" }, dropping anything else. */
export function cleanDecisions(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([id, d]) => CARD_ID.test(id) && DECISIONS.has(d)));
}

/** acceptedRecord({ state, body, now, by }) → the record saved in data/estado.json. */
export function acceptedRecord({ state, body = {}, now = new Date(), by = "A01" }) {
  const accepted = body.plan_aceptado;
  return {
    accepted_at: now.toISOString(),
    accepted_by: by,
    walkthrough_id: state.run?.id ?? null,
    decisiones: cleanDecisions(body.decisiones),
    plan_update: state.plan_update,
    plan_aceptado: accepted && typeof accepted === "object" && Array.isArray(accepted.items) ? accepted : null,
    changes: state.changes,
  };
}
