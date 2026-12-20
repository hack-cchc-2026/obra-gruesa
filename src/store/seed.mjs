// Builds the initial state of the Clorinda scene (Monday 2026-12-21, 18:15 Chile) from the CSVs in
// src/datos/. Photos and fronts are real; people, programa, tarja and messages are simulated.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = join(HERE, "..", "datos");
export const PHOTO_DIR = join(DATA_DIR, "fotos");

export const SCENE = {
  date: "2026-12-21",
  tomorrow: "2026-12-22",
  start: "2026-12-21T21:15:00Z", // 18:15 Chile (UTC-3 in December)
};

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.length > 1 || r[0]);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

const csv = (name) => parseCsv(readFileSync(join(DATA_DIR, name), "utf8"));

const ROLE = {
  "Oficina técnica (dueño del agente)": "oficina_tecnica",
  "Jefe de obra": "jefe_de_obra",
  Capataz: "capataz",
  "Calidad (protocolos)": "calidad",
  Bodega: "bodega",
};

// The scene adds one audio note that is not in the CSV: the posible adicional of the pintura crew.
const EXTRA_MESSAGES = [
  {
    mensaje_id: "M16",
    ocurrio_en_utc: "2026-12-21T20:40:00Z",
    autor_id: "A04",
    texto: "",
    audio_transcript: "Tuvimos que lijar de nuevo las puertas del hall, el dueño pidió otro color después de la primera mano. Los dos toda la tarde, desde la una y media.",
    audio_seconds: 18,
  },
];

export function buildSeed() {
  const fronts = csv("frentes.csv").map((f) => ({
    id: f.frente_id, name: f.nombre, floor: f.piso, description: f.descripcion,
    blocks_access_to: f.bloquea_acceso_a ? f.bloquea_acceso_a.split(";") : [],
  }));
  const actors = csv("actores_simulado.csv").map((a, i) => ({
    id: a.actor_id, name: a.nombre, role: ROLE[a.rol] || "capataz", role_label: a.rol,
    specialty: a.especialidad || null, company: a.empresa,
    front_ids: a.frentes === "todos" ? fronts.map((f) => f.id) : a.frentes.split(";"),
    phone: `+56 9 5555 ${String(1000 + i * 37).slice(-4)}`, channel: a.canal,
  }));
  const dayCols = (w) => Object.fromEntries(Object.entries(w).filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(k)));
  const workers = csv("tarja_simulado.csv").map((w) => ({
    id: w.trabajador_id, name: w.nombre, specialty: w.especialidad, foreman_id: w.capataz_id,
    shift: w.turno, days: dayCols(w),
    ...(w.foto_pendiente_fecha && { photo_pending_date: w.foto_pendiente_fecha }),
  }));
  const constraints = csv("restricciones_simulado.csv").map((r) => ({
    id: r.restriccion_id, item_id: r.partida_id, category: r.categoria, description: r.descripcion,
    owner_id: r.responsable_id, needed_by: r.fecha_necesaria, committed_by: r.fecha_comprometida,
    status: r.estado, released_at: r.fecha_liberacion || null, evidence: r.evidencia || null,
  }));
  const commitments = csv("plan_semanal_simulado.csv").map((row) => ({
    id: row.compromiso_id, item_id: row.partida_id, date: row.fecha, people: Number(row.personas),
    start_time: row.hora_inicio,
  }));
  const program_reference = csv("programa_lookahead_simulado.csv").map((p) => ({
    id: p.partida_id, name: p.nombre, front_id: p.frente_id, specialty: p.especialidad,
    foreman_id: p.responsable_id, start: p.inicio, end: p.fin, crew_size: Number(p.personas),
    status: p.estado,
  }));
  // All group messages, including earlier days: the programa is inferred from the photo history.
  const messages = [...csv("mensajes_terreno_simulado.csv"), ...EXTRA_MESSAGES]
    .sort((a, b) => a.ocurrio_en_utc.localeCompare(b.ocurrio_en_utc))
    .map((m) => ({
      id: m.mensaje_id, chat_id: "grupo", from_id: m.autor_id, text: m.texto || "",
      photo: m.foto || null,
      audio: m.audio_transcript ? { seconds: m.audio_seconds, transcript: m.audio_transcript } : null,
      buttons: [], reply_to: null, at: m.ocurrio_en_utc, status: "read",
    }));

  return {
    meta: {
      now: SCENE.start, scene_step: 1, date: SCENE.date, tomorrow: SCENE.tomorrow,
      obra: { name: "Obra Clorinda", subtitle: "Remodelación, terminaciones" },
      owner_id: "A01", simulated: true,
      // Simulado: the obra already issued respaldos 01 to 06, so the next adicional is N° 07.
      next_respaldo: 7,
    },
    fronts, actors, workers, constraints, commitments, program_reference,
    program_items: [], site_updates: [], messages, findings: [], calls: [],
  };
}
