function isActive(item, date) {
  return item.start <= date && date <= item.end;
}

function listNames(items) {
  return new Intl.ListFormat('es').format(items.map(item => item.name));
}

export function tomorrowRisks({ obra, changes, plan_update, observaciones = [], previousCards = [] }) {
  const { tomorrow: date } = obra;
  const commitments = new Map(obra.commitments.filter(entry => entry.date === date)
    .map(entry => [entry.item_id, entry.id]));
  const itemsById = new Map(obra.items.map(item => [item.id, item]));
  const updates = new Map(plan_update.items.map(item => [item.id, item]));
  const releases = new Map(plan_update.constraints.map(entry => [entry.id, entry.evidence_change_id]));
  const accessVia = new Map(obra.fronts.map(front => [front.id, front.access_via]));
  const active = obra.items.filter(item => isActive(item, date));
  const activeBlockers = active.filter(item => item.blocks_access);
  const scheduled = new Set([...commitments.keys(), ...active.map(item => item.id)]);
  const assigned = obra.items.filter(item => scheduled.has(item.id) ||
    updates.get(item.id)?.mark === 'no_cumplido' && updates.get(item.id)?.window === 'debia_terminar');
  const lowConfidence = new Map(changes.filter(change => change.kind === 'partida' && change.confidence < 0.6)
    .map(change => [change.id, change]));
  const candidateIds = new Set([...scheduled, ...updates.keys()]);
  const blockers = new Map();
  for (const observation of observaciones) {
    if (observation.dice === "bloqueado" || ["avance", "terminado"].includes(observation.dice)) {
      blockers.set(observation.item_id, observation);
    }
  }
  const cards = [];
  const blockerByItem = new Map();

  for (const id of candidateIds) {
    const item = itemsById.get(id);
    if (!item) continue;
    const update = updates.get(id);
    const uncertain = update?.mark === 'adelantado' && update.evidence_change_ids
      .map(changeId => lowConfidence.get(changeId)).find(change => change?.to === update.seen_state);
    if (!scheduled.has(id) && !uncertain) continue;

    const reasons = [];
    const ready = [];
    const messages = new Map();
    function follow(to, text, blocker = null) {
      if (to == null) return;
      if (!messages.has(to)) messages.set(to, []);
      messages.get(to).push({ text, blocker });
    }

    const reported = blockers.get(id);
    if (reported?.dice === "bloqueado") {
      const text = `WhatsApp: «${reported.texto}»`;
      reasons.push({ type: "bloqueo_informado", text, refs: [reported.fuente_id] });
      const request = reported.faltan_marcaciones ? "¿Puedes confirmar quién falta por marcar y completar la tarja?" : "¿Qué falta para liberar el frente y a qué hora queda listo?";
      follow(item.responsible_id, `Para «${item.name}»: ${request}`, text);
    }

    for (const constraint of obra.constraints.filter(entry => entry.item_id === id)) {
      if (releases.has(constraint.id)) {
        ready.push({ text: constraint.description, change_id: releases.get(constraint.id) });
      } else if (constraint.status === 'pendiente') {
        reasons.push({ type: 'restriccion_pendiente', text: constraint.description, refs: [constraint.id] });
        follow(constraint.owner_id, `Sigue pendiente: ${constraint.description}. ¿Lo puedes confirmar hoy para «${item.name}»?`);
      }
    }

    for (const dependencyId of item.depends_on ?? []) {
      const dependency = itemsById.get(dependencyId);
      const seen = updates.get(dependencyId);
      if (seen?.mark === 'sin_evidencia' || seen?.mark === 'no_cumplido' || seen?.seen_state === 'en_curso') {
        const text = seen.mark === 'sin_evidencia'
          ? `El recorrido no muestra «${dependency.name}».`
          : `El recorrido muestra que «${dependency.name}» sigue pendiente.`;
        reasons.push({ type: 'sin_evidencia', text, refs: [dependencyId] });
        follow(dependency.responsible_id, `${text} ¿Me mandas una foto antes de que empiece «${item.name}»?`);
      } else if (seen?.seen_state === 'terminado') {
        ready.push({ text: `Terminado: ${dependency.name}`, change_id: seen.evidence_change_ids[0] });
      }
    }

    if (item.blocks_access && isActive(item, date)) {
      const affected = active.filter(other => other.id !== id &&
        accessVia.get(other.front_id) === item.front_id);
      if (affected.length > 0) {
        const text = `«${item.name}» deja sin paso a ${listNames(affected)}.`;
        reasons.push({ type: 'acceso_bloqueado', text, refs: affected.map(other => other.id) });
        follow(item.responsible_id, `${text} ¿Pueden dejar paso mientras trabajan?`);
      }
    }

    if (scheduled.has(id) && item.responsible_id != null) {
      const conflicts = assigned.filter(other => other.id !== id &&
        other.responsible_id === item.responsible_id && other.front_id !== item.front_id);
      if (conflicts.length > 0) {
        const text = `Además de «${item.name}», mañana te toca ${listNames(conflicts)} en otro frente.`;
        reasons.push({ type: 'doble_asignacion', text, refs: conflicts.map(other => other.id) });
        follow(item.responsible_id, `${text} ¿Alcanzas a hacer todo o movemos un trabajo?`);
      }
    }

    if (uncertain) {
      const text = uncertain.observed_after || `«${item.name}» parece adelantado.`;
      reasons.push({ type: 'adelantado_baja_confianza', text, refs: [id] });
      follow(item.responsible_id, `${text} ¿Me mandas una foto para confirmar el avance?`);
    }

    let status = reported?.dice === "bloqueado" ? "en_riesgo" : uncertain ? 'confirmar' : reasons.length ? 'en_riesgo' : 'listo';
    if (isActive(item, date)) {
      for (const blocker of activeBlockers) {
        if (blocker.id === id || accessVia.get(item.front_id) !== blocker.front_id) continue;
        reasons.push({
          type: 'acceso_bloqueado',
          text: `«${blocker.name}» deja sin paso a «${item.name}».`,
          refs: [blocker.id],
        });
        if (!blockerByItem.has(id)) blockerByItem.set(id, blocker.id);
      }
      if (status === 'listo' && blockerByItem.has(id)) status = 'depende';
    }
    const followups = [...messages].map(([to_id, parts]) => ({
      to_id, channel: 'whatsapp', text: parts.map(({ text }) => text).join(' '),
      blocker: parts.find(({ blocker }) => blocker)?.blocker ?? null,
    }));
    cards.push({ item_id: id, commitment_id: commitments.get(id) ?? null, date, status, reasons, ready, follow: followups });
  }

  const priority = { en_riesgo: 0, confirmar: 1, listo: 2, depende: 3 };
  const previousIds = new Map(previousCards.map((c) => [c.item_id, c.id]));
  let next = Math.max(0, ...previousCards.map((c) => Number(c.id.slice(1))));
  const numberedCards = cards.sort((a, b) => priority[a.status] - priority[b.status])
    .map((card) => ({ id: previousIds.get(card.item_id) ?? `M${++next}`, ...card }));
  const cardIds = new Map(numberedCards.map(card => [card.item_id, card.id]));
  return numberedCards.map(card => ({
    ...card, blocked_by: cardIds.get(blockerByItem.get(card.item_id)) ?? null,
  }));
}

export function matchesFollowup(message, mananaId, follow) {
  return message.manana_id === mananaId && message.to_id === follow.to_id &&
    (message.blocker ?? null) === (follow.blocker ?? null) &&
    (message.request === undefined || message.request === follow.text);
}

export function reviewedRisks({ obra, changes = [], plan, risks, decisions = {}, observaciones = [] }) {
  if (!risks || !plan) return risks;
  const excluded = (id) => decisions[id] === 'rechazado' || decisions[id] === 'por_revisar';
  const items = plan.items.filter((i) => !(i.evidence_change_ids?.length && i.evidence_change_ids.every(excluded)));
  const constraints = (plan.constraints ?? []).filter((c) => !excluded(c.evidence_change_id));
  if (items.length === plan.items.length && constraints.length === (plan.constraints?.length ?? 0)) return risks;
  const updated = tomorrowRisks({ obra, changes: changes.filter((c) => !excluded(c.id)), plan_update: { items, constraints }, observaciones });
  const existingIds = new Map(risks.map(({ item_id, id }) => [item_id, id]));
  const newIds = new Map(updated.map(({ item_id, id }) => [id, existingIds.get(item_id) ?? `M-${item_id}`]));
  return updated.map((card) => ({ ...card, id: newIds.get(card.id), blocked_by: newIds.get(card.blocked_by) ?? null }));
}
