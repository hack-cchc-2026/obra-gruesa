import { ASK_BELOW } from "../lectura/fotos.mjs";

const SITE_DATE = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Santiago" });
const HOUR = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const NOT_READY = /\b(?:no (?:alcanz\w* a (?:terminar|completar|dejar)|(?:qued\w*|est\w*) (?:list[oa]s?|terminad[oa]s?|liberad[oa]s?)|quedo(?=[.,;!]|$)|se (?:termin\w*|complet\w*))|sin (?:terminar|completar|liberar)|(?<!\bno )qued\w* (?:pendiente|a medias)|(?<!\bno )se suspendi\w*)\b/;
const MISSING_SUPPLY = /\b(?:(?<!\bno )falt(?:a|an|aba|aban|o|aron)|no lleg\w*)\s+(?:(?:el|la|los|las|un|uno|una|unos|unas|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|\d+)\s+)?(?:material(?:es)?|insumos?|piezas?|cajas?|herramientas?|equipos?|permisos?|planos?|hormigon|placas?|planchas?|madera)\b/;
const CREW_NAMES = { "Carpintería": ["carpintero", "carpinteros"] };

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
const cardId = (item) => `C-${item.id}`;
const frontCardId = (front) => {
  const slug = front.name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug ? `C-${slug}` : null;
};

function publicText(text) {
  return text.replace(/\bfallas?\b/gi, "compromiso en riesgo");
}

function updateDay(update) {
  const at = update.occurred_at ?? update.at;
  return at?.length === 10 ? at : at ? SITE_DATE.format(new Date(at)) : null;
}

function updateText(update) {
  return update.raw?.text || update.raw?.audio || update.what_happened || "";
}

function normalizedText(text) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

function normalizeUpdate(update, items, today) {
  if (!update.chat_id) return update;
  const text = update.text || update.audio?.transcript;
  if (!text) return null;
  const words = new Set(normalizedText(text).match(/\b[a-z]{5,}\b/g));
  const matches = items.filter((item) => item.foreman_id === update.from_id && activeOn(item, today))
    .filter((item) => normalizedText(item.name).split(/\W+/).some((word) => words.has(word)));
  if (matches.length !== 1) return null;
  const [item] = matches;
  return {
    message_id: update.id, author_id: update.from_id, occurred_at: update.at, item_id: item.id, front_id: item.front_id,
    raw: { text, photo: update.photo },
  };
}

function isPhotoBlocker(update) {
  return update.source_kind === "seen" && update.role === "problema" && !!update.raw?.photo;
}

function reportsNotReady(update) {
  if (update.role && update.role !== "problema") return false;
  const text = normalizedText(updateText(update)).trim();
  return isPhotoBlocker(update) || NOT_READY.test(text) || MISSING_SUPPLY.test(text);
}

function matchesItem(update, item) {
  if (update.role === "contexto" || update.useful_for_decisions === false) return false;
  if (update.item_id != null) return update.item_id === item.id;
  return update.front_id === item.front_id && !!update.specialty && update.specialty === item.specialty;
}

function frontIssues(item, items, updates) {
  return updates.filter((update) => {
    if (update.useful_for_decisions === false || !reportsNotReady(update)) return false;
    if (update.item_id == null) return update.front_id === item.front_id;
    if (update.item_id === item.id) return true;
    return items.some((previous) => previous.id === update.item_id &&
      previous.front_id === item.front_id && previous.end <= item.start);
  }).map((update) => {
    const photo = update.raw?.photo;
    const description = isPhotoBlocker(update) ? update.what_happened : null;
    const proof = evidence(photo ? "foto" : "mensaje", description || updateText(update) || "El frente no quedó listo",
      update.message_id || update.id);
    if (photo) proof.photo = photo;
    Object.assign(proof, { author_id: update.author_id ?? null, at: update.occurred_at ?? update.at ?? null });
    const refs = update.item_id && update.item_id !== item.id ? [proof.ref, update.item_id] : [proof.ref];
    const source = items.find((row) => row.id === update.item_id);
    return { ...issue("frente_no_listo", proof, refs, update.author_id), subject: source?.name };
  });
}

// A photo the reader placed on this partida (or on its frente) goes in as evidence; it never adds a reason.
function photoEvidence(item, updates) {
  return updates.filter((update) => update.raw?.photo && update.useful_for_decisions !== false &&
    update.confidence >= ASK_BELOW &&
    (update.item_id === item.id || (update.item_id == null && update.front_id === item.front_id)))
    .map((update) => {
      const seen = String(update.what_happened || "").split(/(?<=\.)\s/)[0];
      const text = update.raw.text ? `"${update.raw.text}"`
        : `sin texto; según la lectura, ${seen.charAt(0).toLowerCase()}${seen.slice(1)}`;
      return { ...evidence("foto", text, update.message_id), photo: update.raw.photo,
        author_id: update.author_id ?? null, at: update.occurred_at ?? null };
    });
}

function constraintIssues(item, constraints, tomorrow) {
  return constraints.filter((row) => row.item_id === item.id && row.status === "pendiente" &&
    row.needed_by && row.needed_by <= tomorrow).map((row) =>
    issue("restriccion_pendiente", evidence("restriccion", `Pendiente: ${row.description}`, row.id),
      [row.id], row.owner_id));
}

function crewIssues(item, commitment, workers, tomorrow, assignments) {
  if (!commitment) return [];
  const crew = workers.filter((worker) => worker.foreman_id === item.foreman_id);
  const time = commitment.start_time;
  const workerKey = (worker) => worker.id ?? worker;
  const absent = crew.filter((worker) => worker.days?.[tomorrow] !== "P");
  const present = crew.filter((worker) => worker.days?.[tomorrow] === "P");
  const busy = present.filter((worker) => assignments.has(workerKey(worker)));
  const available = [...new Set(present.filter((worker) => !assignments.has(workerKey(worker))).map(workerKey))];
  for (const worker of available.slice(0, commitment.people)) assignments.set(worker, { item, time });
  if (available.length >= commitment.people) return [];
  const details = [
    ...absent.map((worker) => `${worker.name} (${worker.days?.[tomorrow] || "sin registro"})`),
    ...busy.map((worker) => {
      const previous = assignments.get(workerKey(worker));
      return `${worker.name} (P, en ${previous.item.name}${previous.time ? ` a las ${previous.time}` : ""})`;
    }),
  ];
  const text = `Tarja de mañana: ${available.length} de ${commitment.people} personas disponibles` +
    (details.length ? `; faltan ${details.join(", ")}` : "");
  const refs = [...absent.map((worker) => worker.id), ...busy.map((worker) => assignments.get(workerKey(worker)).item.id)];
  return [{ ...issue("cuadrilla_incompleta", evidence("tarja", text, "tarja"), [...new Set(refs)]),
    available: available.length, required: commitment.people }];
}

function findAccessBlocks(eligible, fronts, tomorrow, byTime) {
  const links = [];
  const active = eligible.filter((item) => activeOn(item, tomorrow));
  const itemIds = new Set(eligible.map(cardId));
  const accessFronts = fronts.filter((front) => front.blocks_access_to?.length);
  for (const front of accessFronts) {
    const blocker = active.filter((item) => item.front_id === front.id).sort((a, b) => byTime(a.id, b.id))[0];
    const affected = active.filter((item) => item.front_id !== front.id &&
      front.blocks_access_to.includes(item.front_id));
    if (!blocker || !affected.length) continue;
    const candidate = frontCardId(front);
    const id = candidate && !itemIds.has(candidate) &&
      !accessFronts.some((other) => other !== front && frontCardId(other) === candidate)
      ? candidate : cardId(blocker);
    links.push({ blocker, affected, front, id });
  }
  return links;
}

function accessIssues(item, links) {
  return links.flatMap(({ blocker, affected, front, id }) => {
    if (item === blocker) {
      const text = `${front.name}: el trabajo bloquea el acceso de ${affected.map((row) => row.name).join(", ")}`;
      return [issue("acceso_bloqueado", evidence("programa", text, front.id), affected.map((row) => row.id))];
    }
    if (!affected.includes(item)) return [];
    const text = `El acceso a la partida depende del trabajo en ${front.name}`;
    return [{ ...issue("acceso_bloqueado", evidence("programa", text, front.id), [blocker.id], blocker.foreman_id),
      blockedBy: id }];
  });
}

function whatsapp(item, commitment, primary, actors) {
  const toId = primary?.contact || item.foreman_id || null;
  const name = actors.find((actor) => actor.id === toId)?.name.split(" ")[0];
  const lower = (text) => text.charAt(0).toLowerCase() + text.slice(1);
  const subject = `${lower(item.name)}${commitment?.start_time ? ` a las ${commitment.start_time}` : ""}`;
  const question = {
    frente_no_listo: primary?.subject && primary.subject !== item.name
      ? `¿A qué hora queda terminado lo de ${lower(primary.subject)}? Mañana parte ${subject}.`
      : `¿A qué hora queda listo el trabajo previo a ${subject}?`,
    restriccion_pendiente: `¿Puedes confirmar cuándo se libera la restricción para ${subject}?`,
    cuadrilla_incompleta: `¿Con quién completas la cuadrilla de mañana para ${subject}?`,
    sin_reporte: `¿Puedes mandar una foto de cómo quedó el trabajo de hoy en ${lower(item.name)}?`,
    acceso_bloqueado: `¿En qué horario queda libre el acceso para ${subject}?`,
  }[primary?.type] || `¿Me confirmas que mañana seguimos con ${subject}?`;
  return {
    kind: "whatsapp", to_id: toId, label: name ? publicText(`WhatsApp a ${name}`) : "WhatsApp",
    text: publicText(name ? `${name}, ${question.replace(/^¿(\p{Lu})/u, (_, letter) => `¿${letter.toLowerCase()}`)}` : question),
  };
}

function cardTitle(item, primary) {
  const subject = item.name.trim().split(/\s+/)[0];
  const source = primary?.subject?.trim().split(/\s+/)[0];
  const [singular, plural] = Object.hasOwn(CREW_NAMES, item.specialty)
    ? CREW_NAMES[item.specialty] : ["persona", "personas"];
  const required = primary?.required;
  const [title, fallback] = {
    frente_no_listo: [`${source || "Frente"} pendiente`, "Frente pendiente"],
    restriccion_pendiente: ["Restricción pendiente", "Restricción pendiente"],
    cuadrilla_incompleta: [`Llega ${primary?.available} de ${required} ${required === 1 ? singular : plural}`, "Cuadrilla incompleta"],
    sin_reporte: [`${subject} sin reporte`, "Sin reporte"],
    acceso_bloqueado: ["Acceso por coordinar", "Acceso por coordinar"],
  }[primary?.type] || [subject, "Partida lista"];
  const short = publicText(title).replace(/…|\.{3,}/g, "").trim();
  return short && short.length <= 28 ? short : fallback;
}

// Each piece of evidence says who reported it and when (Chile time), so the oficina técnica can check it.
function sign(proof, actors, contact = null) {
  const nameOf = (id) => actors.find((actor) => actor.id === id)?.name;
  if (proof.kind === "restriccion") {
    return contact && nameOf(contact) ? { ...proof, owner_id: contact, text: `${proof.text} · ${nameOf(contact)}` } : proof;
  }
  if (!proof.author_id || !proof.at) return proof;
  const who = `${nameOf(proof.author_id) || "Terreno"}, ${HOUR.format(new Date(proof.at))}`;
  if (proof.kind !== "foto") return { ...proof, text: `${who}: "${proof.text}"` };
  return { ...proof, text: `Foto de ${who}${proof.text.startsWith("sin texto") ? ", " : ": "}${proof.text}` };
}

function makeCard(item, commitment, found, id, actors, photos = []) {
  const issues = found.map((row) => ({ ...row, proof: sign(row.proof, actors, row.contact) }));
  const extraPhotos = photos.filter((photo) => !issues.some(({ proof }) => proof.kind === "foto" && proof.ref === photo.ref));
  const primary = issues[0];
  const blockedBy = issues.length === 1 ? primary.blockedBy ?? null : null;
  const status = blockedBy ? "depende" : primary ? "en_riesgo" : "listo";
  const severity = timeOf(commitment) === "08:00" &&
    issues.some(({ type }) => type === "frente_no_listo" || type === "restriccion_pendiente") ? 1
    : issues.some(({ type }) => type === "cuadrilla_incompleta") ? 2 : 3;
  const schedule = evidence("programa", `${item.name} · mañana${commitment?.start_time ? ` ${commitment.start_time}` : ""}`,
    commitment?.id || item.id);
  const options = primary ? [OPTIONS[primary.type], [
    "Revisar el orden de las partidas", "Permite avanzar en otro frente", "Hay que coordinar el cambio con las cuadrillas",
  ]].map(([text, pro, contra], index) => ({ text, pro, contra, recommended: index === 0 })) : [];
  return {
    id,
    item_id: item.id, commitment_id: commitment?.id ?? null, front_id: item.front_id,
    status, blocked_by: blockedBy, severity,
    reasons: issues.map(({ type, proof, refs }) => ({ type, text: proof.text, refs })),
    title: cardTitle(item, primary), face_evidence: primary?.proof || schedule,
    evidence: [...issues.map(({ proof }) => proof), ...extraPhotos.map((proof) => sign(proof, actors)), schedule],
    action: whatsapp(item, commitment, primary, actors), options, state: "pendiente", history: [],
  };
}

export function reviewTomorrow({ items, constraints, workers, updates, commitments, fronts, actors, today, tomorrow }) {
  const planned = new Map(commitments.filter((row) => row.date === tomorrow).map((row) => [row.item_id, row]));
  const eligible = items.filter((item) => activeOn(item, tomorrow) || planned.has(item.id));
  const todaysUpdates = updates.filter((update) => updateDay(update) === today &&
    !(update.raw?.photo && update.confidence < ASK_BELOW))
    .map((update) => normalizeUpdate(update, items, today)).filter(Boolean);
  const byTime = (a, b) => timeOf(planned.get(a)).localeCompare(timeOf(planned.get(b)));
  const links = findAccessBlocks(eligible, fronts, tomorrow, byTime);
  // Without end times, earlier commitments reserve people for the day. Break ties by item ID.
  const assignments = new Map();
  const crewByItem = new Map([...eligible].sort((a, b) => byTime(a.id, b.id) || a.id.localeCompare(b.id)).map((item) => [
    item.id, crewIssues(item, planned.get(item.id), workers, tomorrow, assignments),
  ]));

  return eligible.map((item) => {
    const commitment = planned.get(item.id);
    const issues = [
      ...frontIssues(item, items, todaysUpdates),
      ...constraintIssues(item, constraints, tomorrow),
      ...crewByItem.get(item.id),
    ];
    if (activeOn(item, today) && !todaysUpdates.some((update) => matchesItem(update, item))) {
      issues.push(issue("sin_reporte", evidence("programa", `${item.name} debía avanzar hoy y no tiene reporte`, item.id)));
    }
    issues.push(...accessIssues(item, links));
    const id = links.find(({ blocker }) => blocker === item)?.id ?? cardId(item);
    return makeCard(item, commitment, issues, id, actors, photoEvidence(item, todaysUpdates));
  }).sort((a, b) => a.severity - b.severity || byTime(a.item_id, b.item_id));
}
