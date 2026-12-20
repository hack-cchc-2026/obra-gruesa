// Adapter from the recorrido prototype's tomorrow cards (prototipo/recorridos
// GET /api/estado -> manana) to this server's findings shape for /manana.
const SEVERITY = { en_riesgo: 1, confirmar: 2, depende: 3, listo: 4 };
const STATUS = { en_riesgo: "en_riesgo", confirmar: "en_riesgo", depende: "depende", listo: "listo" };

const firstName = (name) => (name || "").split(" ")[0] || name;

export function mananaAFindings(manana, { obra = null, actors = [] } = {}) {
  const items = new Map((obra?.items || []).map((i) => [i.id, i]));
  const names = new Map((actors || []).map((a) => [a.id, a.name]));
  return (manana || []).map((card) => {
    const follow = card.follow?.[0] || null;
    const evidence = [
      ...(card.reasons || []).map((r) => ({ kind: "recorrido", text: r.text, ref: (r.refs || []).join(",") })),
      ...(card.ready || []).map((r) => ({ kind: "recorrido_listo", text: r.text, ref: r.change_id || null })),
    ];
    return {
      id: `R-${card.id}`,
      item_id: card.item_id,
      commitment_id: card.commitment_id ?? null,
      date: card.date,
      status: STATUS[card.status] || "en_riesgo",
      state: "pendiente",
      severity: SEVERITY[card.status] || 2,
      title: card.reasons?.[0]?.text || items.get(card.item_id)?.name || card.id,
      item_name: items.get(card.item_id)?.name || null,
      reasons: card.reasons || [],
      ready: card.ready || [],
      evidence,
      action: follow ? {
        kind: "whatsapp",
        to_id: follow.to_id,
        label: names.has(follow.to_id) ? `WhatsApp a ${firstName(names.get(follow.to_id))}` : "WhatsApp",
        text: follow.text,
      } : null,
      options: [],
      blocked_by: card.blocked_by ? `R-${card.blocked_by}` : null,
      origen: "recorrido",
    };
  });
}

export function findingsDesdeEstado(estado, actors = []) {
  return mananaAFindings(estado?.manana || [], { obra: estado?.obra || null, actors });
}
