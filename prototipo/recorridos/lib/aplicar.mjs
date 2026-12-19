const progress = { terminado: 100, en_curso: 50, sin_empezar: 0 };
const marks = {
  debia_terminar: {
    terminado: 'cumplido', en_curso: 'no_cumplido', sin_empezar: 'no_cumplido',
    no_visto: 'sin_evidencia', bloqueado: 'no_cumplido',
  },
  en_ventana: {
    terminado: 'adelantado', en_curso: 'en_plazo', sin_empezar: 'no_cumplido',
    no_visto: 'sin_evidencia', bloqueado: 'no_cumplido',
  },
  futura: { terminado: 'adelantado', en_curso: 'adelantado' },
};

function planWindow({ start, end }, today) {
  if (end <= today) return 'debia_terminar';
  return start <= today ? 'en_ventana' : 'futura';
}

function unplannedQuestion(observed, frontName) {
  const question = '¿Quién lo hizo? ¿Es un adicional?';
  if (frontName && /^piso\b.*\binstalado\b/i.test(observed)) {
    const name = frontName.replace(/^./, letter => letter.toLowerCase());
    return `Se ve piso nuevo en el ${name} y no está en el programa. ${question}`;
  }
  return question;
}

export function applyToPlan({ obra, changes }) {
  const itemChanges = new Map();
  const constraints = [];
  const unplanned = [];
  const fronts = new Map(obra.fronts.map(front => [front.id, front.name]));
  for (const change of changes) {
    if (change.kind === 'partida') {
      if (!itemChanges.has(change.item_id)) itemChanges.set(change.item_id, []);
      itemChanges.get(change.item_id).push(change);
    } else if (change.kind === 'restriccion' && change.to === 'cumplida') {
      constraints.push({ id: change.constraint_id, status: 'liberada', evidence_change_id: change.id });
    } else if (change.kind === 'fuera_de_programa' &&
      (change.verdict === 'fuera_de_programa' || change.verdict === 'avance' ||
        (change.from === 'no_visto' && (change.to === 'en_curso' || change.to === 'terminado')))) {
      unplanned.push({
        change_id: change.id,
        front_id: change.front_id,
        observed: change.observed_after,
        question: unplannedQuestion(change.observed_after, fronts.get(change.front_id)),
      });
    }
  }

  const items = [];
  const deviations = { no_cumplido: [], sin_evidencia: [] };
  for (const item of obra.items) {
    const readings = itemChanges.get(item.id);
    if (!readings) continue;
    const strongest = readings.reduce((best, change) => change.confidence > best.confidence ? change : best);
    const seen_state = strongest.to;
    const seen_progress = progress[seen_state] ?? null;
    const reported_progress = item.reported_progress ?? null;
    const gap = seen_progress === null || reported_progress === null ? null : seen_progress - reported_progress;
    const discrepancy = gap <= -40 ? 'sobre_informado' : gap >= 40 ? 'sub_informado' : null;
    const window = planWindow(item, obra.today);
    const mark = marks[window][seen_state] ?? null;
    items.push({
      id: item.id, window, seen_state, seen_progress, mark,
      evidence_change_ids: readings.map(change => change.id),
      reported_progress, gap, discrepancy,
    });
    if (window === 'debia_terminar' && deviations[mark]) {
      deviations[mark].push({ item_id: item.id, planned: `terminado el ${item.end}`, seen: seen_state });
    }
  }

  return {
    date: obra.today, items, constraints, unplanned,
    deviations: [...deviations.no_cumplido, ...deviations.sin_evidencia],
  };
}
