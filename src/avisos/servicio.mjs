// D6: Avisos con acuse de recibo, escalamiento a llamada por plazo vencido y vigilancia por hora.
import { newId } from "../store/store.mjs";
import { createRealClock, nextTimeInTz, parseHora, DEFAULT_TZ } from "./reloj.mjs";

const LLAMADA_URL = new URL("../llamada/servicio.mjs", import.meta.url);
const servicesByStore = new WeakMap();

async function defaultImportLlamada() {
  try {
    return await import(LLAMADA_URL.href);
  } catch (err) {
    if (err.code === "ERR_MODULE_NOT_FOUND" && String(err.message).includes("servicio.mjs")) {
      return null;
    }
    throw err;
  }
}

export function createAvisosService({
  store,
  clock = createRealClock(store),
  importLlamada = defaultImportLlamada,
  timeZone = DEFAULT_TZ,
} = {}) {
  const deadlineCancels = new Map();
  const watchCancels = new Map();
  const pendingEscalations = new Map();
  const pendingWatchEvals = new Map();
  let initializingTable = false;

  function clearAllTimers() {
    for (const cancel of deadlineCancels.values()) cancel();
    deadlineCancels.clear();
    for (const cancel of watchCancels.values()) cancel();
    watchCancels.clear();
  }

  function needsDeadline(aviso) {
    return aviso && aviso.estado !== "acusado" &&
      aviso.escalamiento_motivo !== "aviso_sin_acuse" &&
      !aviso.historial?.some(event => event.motivo === "aviso_sin_acuse") &&
      aviso.to_actor_ids.some(id => !aviso.acuses?.[id]);
  }

  function scheduleDeadline(aviso) {
    if (!needsDeadline(aviso)) return null;
    const deadlineMs = Date.parse(aviso.deadline_at);
    if (!Number.isFinite(deadlineMs)) return null;
    const prev = deadlineCancels.get(aviso.id);
    if (prev) prev();
    if (deadlineMs <= clock.nowMs()) {
      deadlineCancels.delete(aviso.id);
      return escalarPorPlazo(aviso.id);
    }
    const cancel = clock.schedule(deadlineMs, () => escalarPorPlazo(aviso.id));
    deadlineCancels.set(aviso.id, cancel);
    return null;
  }

  function scheduleWatch(avisoId, vigilancia) {
    if (vigilancia.estado !== "pendiente") return null;
    const targetMs = Date.parse(vigilancia.programada_at);
    if (!Number.isFinite(targetMs)) return null;
    const prev = watchCancels.get(vigilancia.id);
    if (prev) prev();
    if (targetMs <= clock.nowMs()) {
      watchCancels.delete(vigilancia.id);
      return evaluarVigilancia(avisoId, vigilancia.id);
    }
    const cancel = clock.schedule(targetMs, () => evaluarVigilancia(avisoId, vigilancia.id));
    watchCancels.set(vigilancia.id, cancel);
    return null;
  }

  function rehydrateTimers() {
    const immediate = [];
    for (const aviso of store.all("avisos") || []) {
      const p = scheduleDeadline(aviso);
      if (p) immediate.push(p);
      for (const vig of aviso.vigilancias || []) {
        const vp = scheduleWatch(aviso.id, vig);
        if (vp) immediate.push(vp);
      }
    }
    return immediate.length ? Promise.all(immediate) : Promise.resolve();
  }

  store.on((ev) => {
    if (ev.type === "reset" && !initializingTable) {
      clearAllTimers();
      void rehydrateTimers();
    }
  });

  const ready = rehydrateTimers();

  function ensureTable() {
    if (Array.isArray(store.all("avisos"))) return;
    initializingTable = true;
    try {
      store.replace({ ...store.snapshot(), avisos: [] });
    } finally {
      initializingTable = false;
    }
  }

  function actorName(actorId) {
    return store.get("actors", actorId)?.name || actorId;
  }

  function jefeDeObraId() {
    const actors = store.all("actors") || [];
    const jefe = actors.find((a) => a.role === "jefe_de_obra");
    return jefe?.id || "A02";
  }

  async function invokeLlamada(payload) {
    const mod = await importLlamada();
    if (!mod || typeof mod.llamar !== "function") {
      return { llamada_id: null, simulado: true };
    }
    const res = await mod.llamar(payload, store);
    const llamadaId = res?.id ?? res?.llamada_id ?? null;
    return { llamada_id: llamadaId, simulado: res?.simulado === true };
  }

  function listAvisos() {
    return store.all("avisos") || [];
  }

  function crearAviso({ finding_id = null, to_actor_ids, texto, plazo_min }) {
    if (!Array.isArray(to_actor_ids) || !to_actor_ids.length) {
      throw badRequest("to_actor_ids debe tener al menos un destinatario");
    }
    const recipients = [...new Set(to_actor_ids.map((id) => (typeof id === "string" ? id.trim() : "")).filter(Boolean))];
    if (!recipients.length) throw badRequest("to_actor_ids debe tener al menos un destinatario válido");
    if (typeof texto !== "string" || !texto.trim()) {
      throw badRequest("texto es obligatorio");
    }
    const plazo = Number(plazo_min);
    if (!Number.isFinite(plazo) || plazo <= 0) {
      throw badRequest("plazo_min debe ser un número mayor a 0");
    }

    ensureTable();
    const cleanText = texto.trim();
    const nowMs = clock.nowMs();
    const creadoAt = new Date(nowMs).toISOString();
    const deadlineMs = nowMs + plazo * 60_000;
    const deadlineAt = new Date(deadlineMs).toISOString();
    const id = newId("avi");
    const meta = store.meta();

    const messages = recipients.map((actorId) =>
      store.insert("messages", {
        chat_id: actorId,
        from_id: meta.owner_id,
        text: cleanText,
        photo: null,
        audio: null,
        buttons: [],
        reply_to: null,
        at: creadoAt,
        status: "delivered",
        finding_id: finding_id || null,
        aviso_id: id,
      }),
    );

    const names = recipients.map(actorName).join(", ");
    const aviso = store.insert("avisos", {
      id,
      finding_id: finding_id || null,
      to_actor_ids: recipients,
      texto: cleanText,
      creado_at: creadoAt,
      plazo_min: plazo,
      deadline_at: deadlineAt,
      acuses: {},
      estado: "pendiente",
      llamada_id: null,
      escalamiento_motivo: null,
      escalado_at: null,
      vigilancias: [],
      historial: [
        {
          at: creadoAt,
          tipo: "aviso.creado",
          texto: `Aviso enviado a ${names} (plazo ${plazo} min)`,
        },
      ],
      evento: "aviso.creado",
    });

    scheduleDeadline(aviso);

    return { aviso, messages };
  }

  async function acusarRecibo(avisoId, { actor_id }) {
    ensureTable();
    let aviso = store.get("avisos", avisoId);
    if (!aviso) throw notFound("No existe ese aviso");
    if (typeof actor_id !== "string" || !aviso.to_actor_ids.includes(actor_id)) {
      throw badRequest("actor_id no corresponde a un destinatario de este aviso");
    }

    const deadlineMs = Date.parse(aviso.deadline_at);
    if (
      needsDeadline(aviso) &&
      Number.isFinite(deadlineMs) &&
      clock.nowMs() >= deadlineMs
    ) {
      await escalarPorPlazo(aviso.id);
      aviso = store.get("avisos", avisoId);
    }

    const at = clock.nowIso();
    const acuses = { ...aviso.acuses, [actor_id]: aviso.acuses[actor_id] || at };
    const allAcked = aviso.to_actor_ids.every((id) => Boolean(acuses[id]));

    let estado = aviso.estado;
    if (allAcked) {
      const cancel = deadlineCancels.get(aviso.id);
      if (cancel) {
        cancel();
        deadlineCancels.delete(aviso.id);
      }
      if (estado === "pendiente") estado = "acusado";
    }

    const historial = [
      ...(aviso.historial || []),
      {
        at,
        tipo: "aviso.acusado",
        actor_id,
        texto: `${actorName(actor_id)} acusó recibo`,
      },
    ];

    const updated = store.update("avisos", aviso.id, {
      acuses,
      estado,
      historial,
      evento: "aviso.acusado",
    });
    return { aviso: updated };
  }

  function escalarPorPlazo(avisoId) {
    const inflight = pendingEscalations.get(avisoId);
    if (inflight) return inflight;
    const run = (async () => {
      deadlineCancels.delete(avisoId);
      const aviso = store.get("avisos", avisoId);
      if (!needsDeadline(aviso)) return null;

      const at = clock.nowIso();
      const jefeId = jefeDeObraId();
      const { llamada_id, simulado } = await invokeLlamada({
        to_actor_id: jefeId,
        motivo: "aviso_sin_acuse",
        contexto: { aviso },
        acciones_permitidas: ["acusar_recibo", "reenviar"],
      });

      const latest = store.get("avisos", avisoId);
      if (!needsDeadline(latest)) return null;

      const missing = latest.to_actor_ids.filter((id) => !latest.acuses[id]).map(actorName).join(", ");
      const patch = {
        estado: "escalado",
        llamada_id,
        escalamiento_motivo: "aviso_sin_acuse",
        escalado_at: at,
        historial: [
          ...(latest.historial || []),
          {
            at,
            tipo: "aviso.escalado",
            motivo: "aviso_sin_acuse",
            to_actor_id: jefeId,
            llamada_id,
            simulado,
            texto: `Plazo vencido sin acuse de ${missing}: escalado a ${actorName(jefeId)}${simulado ? " (llamada simulada)" : ""}`,
          },
        ],
        evento: "aviso.escalado",
      };
      if (simulado) patch.simulado = true;

      return store.update("avisos", latest.id, patch);
    })().finally(() => {
      pendingEscalations.delete(avisoId);
    });
    pendingEscalations.set(avisoId, run);
    return run;
  }

  function programarVigilancia(avisoId, { hora, condicion }) {
    ensureTable();
    const aviso = store.get("avisos", avisoId);
    if (!aviso) throw notFound("No existe ese aviso");
    if (!parseHora(hora)) throw badRequest("hora debe tener formato HH:MM");
    if (!condicion || condicion.tipo !== "restriccion_liberada" || typeof condicion.constraint_id !== "string" || !condicion.constraint_id.trim()) {
      throw badRequest("condicion debe ser { tipo: 'restriccion_liberada', constraint_id }");
    }

    const constraintId = condicion.constraint_id.trim();
    const nowMs = clock.nowMs();
    const nowIso = new Date(nowMs).toISOString();
    const target = nextTimeInTz(nowMs, hora, timeZone);

    const vigilancia = {
      id: newId("vig"),
      hora: target.hora,
      programada_at: target.iso,
      condicion: { tipo: "restriccion_liberada", constraint_id: constraintId },
      estado: "pendiente",
      llamada_id: null,
      simulado: false,
      evaluada_at: null,
    };

    const constraint = store.get("constraints", constraintId);
    const label = constraint?.description || constraintId;
    const updated = store.update("avisos", aviso.id, {
      vigilancias: [...(aviso.vigilancias || []), vigilancia],
      historial: [
        ...(aviso.historial || []),
        {
          at: nowIso,
          tipo: "vigilancia.programada",
          constraint_id: constraintId,
          hora: target.hora,
          texto: `Vigilancia programada para las ${target.hora}: ${label}`,
        },
      ],
    });

    scheduleWatch(aviso.id, vigilancia);

    return { aviso: updated, vigilancia };
  }

  function evaluarVigilancia(avisoId, vigId) {
    const inflight = pendingWatchEvals.get(vigId);
    if (inflight) return inflight;
    const run = (async () => {
      watchCancels.delete(vigId);
      const aviso = store.get("avisos", avisoId);
      if (!aviso) return null;
      const watches = aviso.vigilancias || [];
      const current = watches.find((v) => v.id === vigId);
      if (!current || current.estado !== "pendiente") return null;

      const at = clock.nowIso();
      const constraintId = current.condicion.constraint_id;
      const constraint = store.get("constraints", constraintId);
      const label = constraint?.description || constraintId;

      if (constraint?.status === "liberada") {
        const nextWatches = watches.map((v) =>
          v.id === vigId ? { ...v, estado: "cumplida", evaluada_at: at } : v,
        );
        const historial = [
          ...(aviso.historial || []),
          {
            at,
            tipo: "vigilancia.cumplida",
            constraint_id: constraintId,
            hora: current.hora,
            texto: `Restricción liberada antes de las ${current.hora} (${label}); no se realizó llamada`,
          },
        ];
        return store.update("avisos", aviso.id, { vigilancias: nextWatches, historial });
      }

      const jefeId = jefeDeObraId();
      const { llamada_id, simulado } = await invokeLlamada({
        to_actor_id: jefeId,
        motivo: "restriccion_no_liberada",
        contexto: { aviso, constraint, vigilancia_id: current.id },
        acciones_permitidas: ["mover_partida", "reenviar"],
      });

      const latest = store.get("avisos", avisoId);
      if (!latest) return null;
      const latestWatches = latest.vigilancias || [];
      const nextWatches = latestWatches.map((v) =>
        v.id === vigId ? { ...v, estado: "escalada", llamada_id, simulado, evaluada_at: at } : v,
      );
      const historial = [
        ...(latest.historial || []),
        {
          at,
          tipo: "aviso.escalado",
          motivo: "restriccion_no_liberada",
          constraint_id: constraintId,
          to_actor_id: jefeId,
          llamada_id,
          simulado,
          texto: `A las ${current.hora} seguía pendiente "${label}": escalado a ${actorName(jefeId)}${simulado ? " (llamada simulada)" : ""}`,
        },
      ];
      const patch = {
        estado: "escalado",
        llamada_id,
        escalamiento_motivo: "restriccion_no_liberada",
        escalado_at: at,
        escalamiento_hora: current.hora,
        escalamiento_constraint_id: constraintId,
        vigilancias: nextWatches,
        historial,
        evento: "aviso.escalado",
      };
      if (simulado) patch.simulado = true;

      return store.update("avisos", latest.id, patch);
    })().finally(() => {
      pendingWatchEvals.delete(vigId);
    });
    pendingWatchEvals.set(vigId, run);
    return run;
  }

  return {
    listAvisos,
    crearAviso,
    acusarRecibo,
    escalarPorPlazo,
    programarVigilancia,
    evaluarVigilancia,
    clearAllTimers,
    clock,
    ready,
  };
}

export function getAvisosService(store) {
  let svc = servicesByStore.get(store);
  if (!svc) {
    svc = createAvisosService({ store });
    servicesByStore.set(store, svc);
  }
  return svc;
}

export function configureAvisosService(store, options) {
  const prev = servicesByStore.get(store);
  prev?.clearAllTimers();
  const svc = createAvisosService({ store, ...options });
  servicesByStore.set(store, svc);
  return svc;
}

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function notFound(message) {
  const err = new Error(message);
  err.status = 404;
  return err;
}
