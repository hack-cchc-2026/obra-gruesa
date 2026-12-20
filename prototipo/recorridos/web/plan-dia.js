// The day's program after the OT's decisions. Shared by the page (app.js, Programa and Resumen) and the
// daily report (routes/reporte.mjs), so the printed sheet shows the same plan the OT sees on screen.

// Same mark table as lib/aplicar.mjs, for a partida whose state today comes from an accepted report.
export const REPORT_MARKS = {
  debia_terminar: { terminado: "cumplido", en_curso: "no_cumplido" },
  en_ventana: { terminado: "adelantado", en_curso: "en_plazo" },
  futura: { terminado: "adelantado", en_curso: "adelantado" },
};
export const REPORT_PROGRESS = { terminado: 100, en_curso: 50 };
export const planWindowOf = ({ start, end } = {}, today) => (end <= today ? "debia_terminar" : start <= today ? "en_ventana" : "futura");

// A card made only from the other sources (WhatsApp, fotos) changes the program as the OT decides it:
// accepted, its state sets today's stamp, as a video reading would; left por revisar, the partida keeps
// its previous state and shows as por revisar; rejected, nothing changes.
export function applyReports(items, reports, decisions, itemOf, today) {
  const byItem = new Map(items.map((i) => [i.id, i]));
  for (const c of reports) {
    const decision = decisions[c.id];
    const { rejected, por_revisar, ...prev } = byItem.get(c.item_id) || {};
    const it = itemOf(c.item_id) || {};
    const base = { evidence_change_ids: [], reported_progress: it.reported_progress ?? null, ...prev, id: c.item_id };
    if (decision === "aceptado" && c.to in REPORT_PROGRESS) {
      const window = base.window ?? planWindowOf(it, today);
      const seen = c.to === "en_curso" ? c.avance_pct ?? REPORT_PROGRESS.en_curso : REPORT_PROGRESS[c.to];
      const gap = base.reported_progress === null ? null : seen - base.reported_progress;
      const discrepancy = gap === null ? null : gap <= -40 ? "sobre_informado" : gap >= 40 ? "sub_informado" : null;
      byItem.set(c.item_id, { ...base, window, seen_state: c.to, seen_progress: seen, mark: REPORT_MARKS[window]?.[c.to] ?? null, gap, discrepancy, report_id: c.id });
    } else if (decision === "por_revisar") {
      byItem.set(c.item_id, { ...base, mark: null, seen_progress: null, gap: null, discrepancy: null, por_revisar: true });
    }
  }
  return [...byItem.values()];
}

// The plan update with the OT's decisions applied: a partida whose evidence was all rejected or left por
// revisar keeps its row and its previous state, without today's stamp. Reports are the cards made only
// from the other sources (see applyReports).
export function effectivePlan(pu, decisions = {}, reports = [], itemOf = () => null, today) {
  if (!pu) return null;
  const out = (id) => decisions[id] === "rechazado" || decisions[id] === "por_revisar";
  const fromVideo = pu.items.map((i) => (i.evidence_change_ids?.length && i.evidence_change_ids.every(out)
    ? { ...i, mark: null, seen_state: null, seen_progress: null, gap: null, discrepancy: null, ...(i.evidence_change_ids.some((id) => decisions[id] === "por_revisar") ? { por_revisar: true } : { rejected: true, reported_progress: null }) }
    : i));
  const items = reports.length ? applyReports(fromVideo, reports, decisions, itemOf, today) : fromVideo;
  return {
    ...pu,
    items,
    constraints: (pu.constraints ?? []).filter((c) => !out(c.evidence_change_id)),
    unplanned: (pu.unplanned ?? []).filter((u) => !out(u.change_id)),
  };
}

/**
 * Keeps the accepted outcome of a report whose source was removed, without restoring its source or its
 * review card: `carried` are plan items with a report_id, from the last accepted plan.
 */
export function withCarriedReports(plan, carried = [], decisions = {}, reports = []) {
  if (!plan || !carried.length) return plan;
  const items = new Map(plan.items.map((i) => [i.id, i]));
  for (const saved of carried) {
    if (decisions[saved.report_id] === "aceptado" && !reports.some((c) => c.item_id === saved.id)) items.set(saved.id, saved);
  }
  return { ...plan, items: [...items.values()] };
}
