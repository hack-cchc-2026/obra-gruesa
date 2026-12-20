// The server also flags commitments outside the window. Keep those in notices only.
export function tomorrowPlan(obra, plan, decisions, risks, { changes = [], confirmed = false } = {}) {
  const accepted = (id) => decisions[id] === "aceptado" || (confirmed && !decisions[id]);
  const rejected = new Set();
  const updates = new Map();
  for (const row of plan?.items || []) {
    if (row.rejected) rejected.add(row.id);
    if (row.rejected || row.por_revisar) continue;
    if (row.report_id) {
      if (accepted(row.report_id)) updates.set(row.id, row.seen_state);
      continue;
    }
    const ids = row.evidence_change_ids || [];
    if (!ids.some(accepted)) continue;
    // The strongest reading of the original proposal may have been rejected.
    const readings = (changes || []).filter((c) => ids.includes(c.id) && accepted(c.id));
    const strongest = readings.sort((a, b) => b.confidence - a.confidence)[0];
    updates.set(row.id, strongest?.to ?? row.seen_state);
  }
  const released = new Set((plan?.constraints || []).filter((row) =>
    row.status === "liberada" && accepted(row.evidence_change_id)
  ).map((row) => row.id));
  const items = new Map(obra.items.map((item) => [item.id, item]));
  const cards = new Map((risks || []).map((card) => [card.item_id, card]));
  const groups = { recommended: [], blocked: [], finished: [] };

  for (const item of obra.items) {
    if (!(item.start <= obra.tomorrow && obra.tomorrow <= item.end)) continue;
    if (updates.get(item.id) === "terminado") {
      groups.finished.push(item);
      continue;
    }
    const card = cards.get(item.id);
    const blockers = [];
    for (const id of item.depends_on || []) {
      const previous = items.get(id);
      const state = updates.get(id);
      const missing = card?.reasons.some((r) => r.type === "sin_evidencia" && r.refs.includes(id));
      if (state === "terminado") continue;
      if (!state && !missing && !rejected.has(id) && previous?.reported_progress === 100) continue;
      const late = previous?.end <= obra.today && (state === "en_curso" ||
        state === "sin_empezar" || (!state && previous.reported_progress != null && previous.reported_progress < 100));
      blockers.push(`${late ? "Predecesora atrasada" : "Falta confirmar el término de la predecesora"} · ${previous?.name || "Partida sin identificar"}`);
    }
    for (const constraint of obra.constraints) {
      if (constraint.item_id !== item.id || constraint.status === "liberada" || released.has(constraint.id)) continue;
      blockers.push(`Restricción pendiente · ${constraint.description}`);
    }
    const coordination = new Set();
    for (const reason of card?.reasons || []) {
      if (reason.type === "bloqueo_informado") blockers.push(reason.text);
      if (reason.type === "acceso_bloqueado") coordination.add("coordinar el acceso");
      if (reason.type === "doble_asignacion") coordination.add("confirmar la cuadrilla");
      if (reason.type === "adelantado_baja_confianza") coordination.add("confirmar el avance");
    }
    groups[blockers.length ? "blocked" : "recommended"].push({ item, blockers, coordination: [...coordination] });
  }
  return groups;
}

export function tomorrowView(obra, plan, decisions, risks, { esc, dayLabel, icon, changes, confirmed }) {
  const { recommended, blocked, finished } = tomorrowPlan(obra, plan, decisions, risks, { changes, confirmed });
  const row = ({ item, blockers, coordination }) => {
    const front = obra.fronts.find((f) => f.id === item.front_id);
    return `<li><b>${esc(item.name)}</b>
      <span>${esc(front?.name)} · ${esc(item.specialty)}</span>
      ${blockers.map((reason) => `<p>${esc(reason)}</p>`).join("")}
      ${coordination.length ? `<strong>Antes de partir, ${coordination.join(" y ")}.</strong>` : ""}
    </li>`;
  };
  return `<header class="view-head"><div><h1>Plan para mañana · ${dayLabel(obra.tomorrow, true)}</h1>
    <span>${risks ? "Programa y cambios aceptados en Revisiones" : "Plan preliminar del programa · falta revisar los riesgos"}</span></div>
    <button class="btn ghost" data-tab="${plan ? "revisiones" : "fuentes"}">${plan ? "Ver revisiones" : "Ir a Fuentes"}${icon("arrowRight")}</button></header>
    <div class="tomorrow-plan">
      <section class="sl ok"><h3><span class="sl-dot"></span>Recomendadas<b>${recommended.length}</b></h3>
        ${recommended.length ? `<ul>${recommended.map(row).join("")}</ul>` : '<p class="sl-empty">Sin partidas para recomendar.</p>'}
      </section>
      <section class="sl late"><h3><span class="sl-dot"></span>No pueden partir<b>${blocked.length}</b></h3>
        ${blocked.length ? `<ul>${blocked.map(row).join("")}</ul>` : '<p class="sl-empty">Sin partidas bloqueadas.</p>'}
      </section>
      ${finished.length ? `<section class="sl"><h3>Terminadas hoy<b>${finished.length}</b></h3>${finished.map((item) => esc(item.name)).join(" · ")}</section>` : ""}
    </div>`;
}
