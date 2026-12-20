const rank = { bloqueado: -1, sin_empezar: 0, en_curso: 1, terminado: 2, pendiente: 0, cumplida: 1 };

function key({ kind, front_id, item_id, constraint_id }) {
  return JSON.stringify([kind, front_id, item_id, constraint_id]);
}

function evidence(state) {
  if (!state || state.frame == null || state.state === 'no_visto') return null;
  const { walkthrough_id, frame, frame_t, box } = state;
  return { walkthrough_id, frame, frame_t, box: box == null ? null : [...box] };
}

function verdict(kind, from, to) {
  if (from === 'no_visto' || to === 'no_visto') return 'no_visto';
  if (from === to) return 'sin_cambio';
  if (rank[to] < rank[from]) return 'retroceso';
  return kind === 'fuera_de_programa' ? 'fuera_de_programa' : 'avance';
}

export function compareWalkthroughs(before, after) {
  const previous = new Map(before.map(state => [key(state), state]));
  const current = new Map(after.map(state => [key(state), state]));
  return [...new Set([...previous.keys(), ...current.keys()])].map((id, index) => {
    const earlier = previous.get(id);
    const later = current.get(id);
    const { kind, front_id, item_id, constraint_id } = later ?? earlier;
    const from = earlier?.state ?? 'no_visto';
    const to = later?.state ?? 'no_visto';
    return {
      id: `C${String(index + 1).padStart(2, '0')}`,
      kind, front_id, item_id, constraint_id, from, to,
      verdict: verdict(kind, from, to),
      observed_before: earlier?.observed ?? null,
      observed_after: later?.observed ?? null,
      before: evidence(earlier),
      after: evidence(later),
      confidence: Math.min(earlier?.confidence ?? 1, later?.confidence ?? 1),
    };
  });
}
