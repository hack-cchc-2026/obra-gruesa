// State of each information agent and the log of what agents and the orchestrator did (AGENTES.md,
// section 4). Every change goes out as an SSE event through `emit` and stays in the log.
const HISTORIAL = 5;
const ESTADOS = ["esperando", "trabajando", "listo", "error"];

/** createEstadoAgentes({ registro, emit, now }) */
export function createEstadoAgentes({ registro, emit, now = () => new Date() }) {
  let estados = new Map();
  let historial = new Map();
  let log = [];

  const at = () => now().toISOString();
  const publish = (event, data) => {
    log.push({ event, data });
    emit(event, data);
  };

  return {
    estado(tipo, estado, fuente_id) {
      if (!ESTADOS.includes(estado)) throw new Error(`Estado de agente desconocido: ${estado}`);
      estados.set(tipo, estado);
      publish("agente.estado", { tipo, estado, ...(fuente_id ? { fuente_id } : {}), at: at() });
    },
    paso(tipo, texto, fuente_id) {
      publish("agente.paso", { tipo, texto, ...(fuente_id ? { fuente_id } : {}), at: at() });
    },
    orquestador(texto, observacion_ids = []) {
      publish("orquestador.paso", { texto, observacion_ids, at: at() });
    },
    /** Remembers the files an agent read, newest first. */
    archivos(tipo, fuentes) {
      const previous = (historial.get(tipo) || []).filter((f) => !fuentes.some((n) => n.id === f.fuente_id));
      const added = fuentes.map((f) => ({ fuente_id: f.id, titulo: f.titulo, archivo: f.archivo ?? null, recibido_at: f.recibido_at, simulado: f.simulado !== false }));
      historial.set(tipo, [...added.reverse(), ...previous].slice(0, HISTORIAL));
    },
    lista() {
      return registro.agentes().map(({ agente }) => ({
        ...agente,
        estado: estados.get(agente.tipo) ?? "esperando",
        historial: historial.get(agente.tipo) ?? [],
      }));
    },
    registro: () => log,
    reiniciar() {
      estados = new Map();
      historial = new Map();
      log = [];
    },
  };
}
