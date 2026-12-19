const ACCESS_FRONTS = { F03: ["F05", "F07"] };
const SITE_DATE = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Santiago" });
const NOT_READY = /\b(?:no (?:alcanz\w* a (?:terminar|completar|dejar)|(?:qued\w*|est\w*) (?:list[oa]s?|terminad[oa]s?|liberad[oa]s?)|quedo(?=[.,;!]|$)|se (?:termin\w*|complet\w*))|sin (?:terminar|completar|liberar)|(?<!\bno )falt(?:a|an|aba|aban|o|aron))\b/;

const OPTIONS = {
  frente_no_listo: ["Reprogramar después de liberar el frente", "Evita intervenir un frente sin terminar", "Hay que cambiar el orden del trabajo"],
  restriccion_pendiente: ["Liberar la restricción antes de partir", "Permite mantener el orden del programa", "Depende de la confirmación del responsable"],
  cuadrilla_incompleta: ["Completar la cuadrilla antes de partir", "Permite mantener el inicio previsto", "Puede requerir mover personas de otro frente"],
  sin_reporte: ["Pedir evidencia del avance antes de comprometer", "Aclara qué queda por hacer", "Hay que esperar la respuesta"],
  acceso_bloqueado: ["Coordinar una ventana de paso", "Permite trabajar sin cerrar el acceso", "Hay que coordinar el orden de entrada"],
};

const activeOn = (item, day) => item.start <= day && day <= item.end;
const timeOf = (commitment) => commitment?.start_time || "24:00";
const evidence = (kind, text, ref) => ({ kind, text: publicText(text), ref });
const issue = (type, proof, refs = [proof.ref], contact = null) => ({ type, proof, refs, contact });

function publicText(text) {
  return text.replace(/\bfallas?\b/gi, "compromiso en riesgo");
}

function updateDay(update) {
  const at = update.occurred_at;
  return at?.length === 10 ? at : at ? SITE_DATE.format(new Date(at)) : null;
}

function updateText(update) {
  return update.raw?.text || update.raw?.audio || update.what_happened || "";
}

function reportsNotReady(update) {
  if (update.role && update.role !== "problema") return false;
  const words = updateText(update).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  return NOT_READY.test(words) || (update.role === "problema" && !!update.raw?.photo);
}

function matchesItem(update, item) {
  if (update.role === "contexto" || update.useful_for_decisions === false) return false;
  if (update.item_id != null) return update.item_id === item.id;
  return update.front_id === item.front_id && !!update.specialty && update.specialty === item.specialty;
}

function frontIssues(item, items, updates) {
  return updates.filter((update) => {
    if (!reportsNotReady(update)) return false;
    if (update.item_id == null) return update.front_id === item.front_id;
    if (update.item_id === item.id) return true;
    return items.some((previous) => previous.id === update.item_id &&
      previous.front_id === item.front_id && previous.end <= item.start);
  }).map((update) => {
    const photo = update.raw?.photo;
    const proof = evidence(photo ? "foto" : "mensaje", updateText(update) || "El frente no quedó listo",
      update.message_id || update.id);
    if (photo) proof.photo = photo;
    const refs = update.item_id && update.item_id !== item.id ? [proof.ref, update.item_id] : [proof.ref];
    return issue("frente_no_listo", proof, refs, update.author_id);
  });
}

function constraintIssues(item, constraints, tomorrow) {
  return constraints.filter((row) => row.item_id === item.id && row.status === "pendiente" &&
    row.needed_by && row.needed_by <= tomorrow).map((row) =>
    issue("restriccion_pendiente", evidence("restriccion", `Pendiente: ${row.description}`, row.id),
      [row.id], row.owner_id));
}

function crewIssues(item, commitment, workers, tomorrow) {
  if (!commitment) return [];
  const crew = workers.filter((worker) => worker.foreman_id === item.foreman_id);
  const absent = crew.filter((worker) => worker.days?.[tomorrow] !== "P");
  const present = crew.length - absent.length;
  if (present >= commitment.people) return [];
  const details = absent.map((worker) => `${worker.name} (${worker.days?.[tomorrow] || "sin registro"})`);
  const text = `Tarja de mañana: ${present} de ${commitment.people} personas presentes` +
    (details.length ? `; faltan ${details.join(", ")}` : "");
  return [issue("cuadrilla_incompleta", evidence("tarja", text, "tarja"), absent.map((worker) => worker.id))];
}

function accessIssues(item, blocker, affected, fronts) {
  if (!blocker || (item !== blocker && !affected.includes(item))) return [];
  const front = fronts.find((row) => row.id === blocker.front_id);
  const name = front?.name || "La escalera";
  const text = item === blocker
    ? `${name} es el único acceso a los frentes de ${affected.map((row) => row.name).join(", ")}`
    : `El acceso a la partida depende del trabajo en ${name}`;
  const refs = item === blocker ? affected.map((row) => row.id) : [blocker.id];
  return [issue("acceso_bloqueado", evidence("programa", text, blocker.front_id), refs, blocker.foreman_id)];
}

function whatsapp(item, commitment, primary, actors) {
  const toId = primary?.contact || item.foreman_id || null;
  const name = actors.find((actor) => actor.id === toId)?.name.split(" ")[0];
  const subject = `${item.name}${commitment?.start_time ? ` a las ${commitment.start_time}` : ""}`;
  const question = {
    frente_no_listo: `¿A qué hora queda listo el trabajo previo a ${subject}?`,
    restriccion_pendiente: `¿Puedes confirmar cuándo se libera la restricción para ${subject}?`,
    cuadrilla_incompleta: `¿Con quién completas la cuadrilla de mañana para ${subject}?`,
    sin_reporte: `¿Puedes mandar una foto de cómo quedó el trabajo de hoy en ${item.name}?`,
    acceso_bloqueado: `¿En qué horario queda libre el acceso para ${subject}?`,
  }[primary?.type] || `¿Me confirmas que mañana seguimos con ${subject}?`;
  return {
    kind: "whatsapp", to_id: toId, label: name ? publicText(`WhatsApp a ${name}`) : "WhatsApp",
    text: publicText(name ? `${name}, ${question}` : question),
  };
}

function makeCard(item, commitment, issues, blocker, actors) {
  const primary = issues[0];
  const dependent = item !== blocker && issues.length === 1 && primary.type === "acceso_bloqueado";
  const status = dependent ? "depende" : primary ? "en_riesgo" : "listo";
  const severity = timeOf(commitment) === "08:00" &&
    issues.some(({ type }) => type === "frente_no_listo" || type === "restriccion_pendiente") ? 1
    : issues.some(({ type }) => type === "cuadrilla_incompleta") ? 2 : 3;
  const schedule = evidence("programa", `${item.name} · mañana${commitment?.start_time ? ` ${commitment.start_time}` : ""}`,
    commitment?.id || item.id);
  const options = primary ? [OPTIONS[primary.type], [
    "Revisar el orden de las partidas", "Permite avanzar en otro frente", "Hay que coordinar el cambio con las cuadrillas",
  ]].map(([text, pro, contra], index) => ({ text, pro, contra, recommended: index === 0 })) : [];
  const title = status === "en_riesgo" ? `Compromiso en riesgo: ${item.name}`
    : status === "depende" ? `Acceso por coordinar: ${item.name}` : item.name;
  return {
    id: item === blocker ? "C-escalera" : `C-${item.id}`,
    item_id: item.id, commitment_id: commitment?.id ?? null, front_id: item.front_id,
    status, blocked_by: dependent ? "C-escalera" : null, severity,
    reasons: issues.map(({ type, proof, refs }) => ({ type, text: proof.text, refs })),
    title: publicText(title), face_evidence: primary?.proof || schedule,
    evidence: [...issues.map(({ proof }) => proof), schedule],
    action: whatsapp(item, commitment, primary, actors), options, state: "pendiente", history: [],
  };
}

export function reviewTomorrow({ items, constraints, workers, updates, commitments, fronts, actors, today, tomorrow }) {
  const planned = new Map(commitments.filter((row) => row.date === tomorrow).map((row) => [row.item_id, row]));
  const eligible = items.filter((item) => activeOn(item, tomorrow) || planned.has(item.id));
  const todaysUpdates = updates.filter((update) => updateDay(update) === today);
  const byTime = (a, b) => timeOf(planned.get(a)).localeCompare(timeOf(planned.get(b)));
  const blocker = eligible.filter((item) => ACCESS_FRONTS[item.front_id] && activeOn(item, tomorrow))
    .sort((a, b) => byTime(a.id, b.id))[0];
  const affected = blocker ? eligible.filter((item) => activeOn(item, tomorrow) &&
    ACCESS_FRONTS[blocker.front_id].includes(item.front_id)) : [];

  return eligible.map((item) => {
    const commitment = planned.get(item.id);
    const issues = [
      ...frontIssues(item, items, todaysUpdates),
      ...constraintIssues(item, constraints, tomorrow),
      ...crewIssues(item, commitment, workers, tomorrow),
    ];
    if (activeOn(item, today) && !todaysUpdates.some((update) => matchesItem(update, item))) {
      issues.push(issue("sin_reporte", evidence("programa", `${item.name} debía avanzar hoy y no tiene reporte`, item.id)));
    }
    if (affected.length) issues.push(...accessIssues(item, blocker, affected, fronts));
    return makeCard(item, commitment, issues, affected.length ? blocker : null, actors);
  }).sort((a, b) => a.severity - b.severity || byTime(a.item_id, b.item_id));
}
