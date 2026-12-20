// Example invocations of llamar() (src/llamada/servicio.mjs) on the Clorinda scene, for the
// demo and the tests. They only pick rows of the state: the facts and the lines come from llamar().
import { findAdicional } from "./agente.mjs";
import { runAudit } from "../server/routes/manana.mjs";
import { attendanceCrews, cardActions } from "./servicio.mjs";

const jefeDeObra = (state) => state.actors.find((a) => a.role === "jefe_de_obra")?.id || null;

const attendanceExample = (id, name) => ({
  nombre: `Avisar a ${name} por marcajes pendientes`,
  build(store) {
    if (!attendanceCrews(store.snapshot()).some(crew => crew.id === id)) return null;
    return { to_actor_id: id, motivo: "marcaje_pendiente" };
  },
});

export const EJEMPLOS = {
  incidencia: {
    nombre: "Compromiso en riesgo",
    async build(store) {
      const tomorrow = () => store.snapshot().findings.filter((f) => f.date === store.meta().tomorrow);
      if (!tomorrow().length) await runAudit(store);
      const card = tomorrow()
        .filter((c) => c.status === "en_riesgo" && c.state === "pendiente" && c.action)
        .sort((a, b) => a.severity - b.severity)[0];
      if (!card) return null;
      return {
        to_actor_id: jefeDeObra(store.snapshot()), motivo: "compromiso_en_riesgo",
        contexto: { finding_id: card.id, ...(card.face_evidence?.photo ? { foto: card.face_evidence.photo } : {}) },
        acciones_permitidas: cardActions(card),
      };
    },
  },
  adicional: {
    nombre: "Posible adicional",
    async build(store) {
      const a = await findAdicional(store.snapshot());
      if (!a) return null;
      return {
        to_actor_id: jefeDeObra(store.snapshot()), motivo: "posible_adicional",
        contexto: { adicional_message_id: a.message_id },
        acciones_permitidas: ["registrar_adicional", "descartar", "pedir_evidencia"],
      };
    },
  },
  "marcaje-pedro": attendanceExample("A06", "Pedro"),
  "marcaje-juanito": attendanceExample("A11", "Juanito"),
  "zona-inmediata": {
    nombre: "Pedir a Daniel que vaya a Oficina 7 por el video pendiente",
    build(store) {
      const worker = store.get("workers", "T16");
      const front = store.get("fronts", "F09");
      if (!worker || !front) return null;
      return {
        to_actor_id: worker.foreman_id, motivo: "dirigirse_a_zona",
        contexto: { worker_id: worker.id, zona: front.name, variante: "inmediato_sin_video" },
      };
    },
  },
};
