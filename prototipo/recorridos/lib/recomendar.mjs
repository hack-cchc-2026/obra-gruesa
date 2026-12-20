// Deterministic rules, no model call: what the agent recommends for one review card, and what the day's
// planificación says about each partida. Inputs follow the /api/fuentes contract: an evidencia has
// { fuente_id, item_id, dice, avance_pct, media, confianza }; the caller may add the fuente's
// { tipo, formato, titulo } to name it in the motivo.

const VIDEO_STRONG = 0.8;
const PHOTO_CLEAR = 0.6;
const REPORT_MIN = 0.5;

// What one source says about a partida: terminado, avance, sin_avance or problema.
export function videoSignal(change) {
  if (!change || change.verdict === "no_visto") return null;
  if (change.verdict === "retroceso") return "problema";
  if (change.verdict === "sin_cambio") return "sin_avance";
  return ["terminado", "cumplida"].includes(change.to) ? "terminado" : "avance";
}
export function evidenceSignal(e) {
  if (["retroceso", "bloqueado"].includes(e.dice)) return "problema";
  if (["sin_cambio", "no_iniciado"].includes(e.dice)) return "sin_avance";
  return e.dice === "terminado" || e.avance_pct === 100 ? "terminado" : "avance";
}
const isProgress = (s) => s === "avance" || s === "terminado";
const agrees = (video, other) => video === other || (video === "sin_avance" && other === "problema");

const SAYS = { terminado: "dice que está terminada", avance: "dice que avanzó sin terminar", sin_avance: "dice que no avanzó", problema: "informa un problema" };
function sourceName(e) {
  if (e.tipo === "whatsapp" && e.titulo) return e.titulo.replace(" · ", " de ");
  if (e.tipo === "foto") return "la foto de obra";
  return e.titulo || "otra fuente";
}
const result = (opcion, motivo, evs) => ({ opcion, motivo, fuente_ids: [...new Set(evs.map((e) => e.fuente_id))] });

/** recommend(change, evidencias) → { opcion: "aceptar" | "rechazar" | "por_revisar", motivo, fuente_ids } */
export function recommend(change, evidencias = []) {
  const evs = evidencias.filter((e) => e?.dice);
  const video = videoSignal(change);
  if (video) {
    if (!evs.length) {
      return (change.confidence ?? 0) >= VIDEO_STRONG
        ? result("aceptar", "Solo lo muestra el video, con confianza alta.", [])
        : result("por_revisar", "Solo lo muestra el video y la confianza no es alta: falta otra fuente.", []);
    }
    const problem = isProgress(video) && evs.find((e) => evidenceSignal(e) === "problema");
    if (problem) {
      return problem.media
        ? result("rechazar", `${sourceName(problem)} informa un problema con foto que el video no muestra.`, [problem])
        : result("por_revisar", `${sourceName(problem)} informa un problema que el video no muestra, sin foto.`, [problem]);
    }
    const against = evs.find((e) => !agrees(video, evidenceSignal(e)));
    if (against) return result("por_revisar", `El video y ${sourceName(against)} no coinciden: el mensaje ${SAYS[evidenceSignal(against)]}.`, evs);
    return result("aceptar", `El video y ${sourceName(evs[0])} coinciden.`, evs);
  }
  if (!evs.length) return result("por_revisar", "Ninguna fuente informa sobre esta partida.", []);
  if (new Set(evs.map(evidenceSignal)).size > 1) return result("por_revisar", "Las fuentes no coinciden entre sí.", evs);
  const clear = evs.find((e) => e.media && (e.confianza ?? 0) >= PHOTO_CLEAR);
  if (clear) return result("aceptar", `No se vio en el video, pero ${sourceName(clear)} trae una foto clara. Confianza media.`, evs);
  return result("por_revisar", `Solo ${sourceName(evs[0])}, sin foto clara: falta verlo en obra.`, evs);
}

/**
 * planningComments(planificacion, changes, evidencias) → [{ item_id, caso, meta }]
 * caso: con_avance | sin_informacion | sin_avance (planned) or fuera_de_plan (progress, not planned).
 * A weak report (no photo, confianza under 0.5) does not count. No planificación, no comments.
 */
export function planningComments(planificacion, changes = [], evidencias = []) {
  if (!planificacion?.items?.length) return [];
  const planned = new Map(planificacion.items.map((p) => [p.item_id, p.meta ?? null]));
  const partidas = (changes || []).filter((c) => c.kind === "partida" && c.item_id);
  const ids = new Set([...planned.keys(), ...partidas.map((c) => c.item_id), ...evidencias.map((e) => e.item_id)]);
  return [...ids].flatMap((id) => {
    const signals = [
      ...partidas.filter((c) => c.item_id === id).map(videoSignal),
      ...evidencias.filter((e) => e.item_id === id && (e.media || (e.confianza ?? 1) >= REPORT_MIN)).map(evidenceSignal),
    ].filter(Boolean);
    const progress = signals.some(isProgress);
    const still = signals.some((s) => !isProgress(s));
    if (!planned.has(id)) return progress && !still ? [{ item_id: id, caso: "fuera_de_plan", meta: null }] : [];
    return [{ item_id: id, caso: still ? "sin_avance" : progress ? "con_avance" : "sin_informacion", meta: planned.get(id) }];
  });
}
