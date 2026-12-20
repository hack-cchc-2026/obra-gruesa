// Video information agent (AGENTES.md, section 2): cuts the walkthrough into frames, reads them with
// the model (lib/leer.mjs), compares with the previous walkthrough (lib/comparar.mjs) and turns each
// change into an observation in the common language. Frames marked private never become evidence.
import { createHash } from "node:crypto";
import { createReadStream, readFileSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compareWalkthroughs } from "../comparar.mjs";
import { extractFrames } from "../frames.mjs";
import { readWalkthrough } from "../leer.mjs";
import { ask as llmAsk } from "../llm.mjs";

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "data");
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

export const agente = {
  tipo: "video",
  nombre: "Agente de video",
  descripcion: "Lee el recorrido en video: corta cuadros, ve el estado de cada frente y lo compara con el recorrido anterior.",
  acepta: [".mp4", ".mov", ".m4v", ".webm"],
  usa_modelo: true,
  simulado: false,
};

const committed = (id) => ({ ...readJson(path.join(DATA, "recorridos", id, "meta.json")), dir: path.join(DATA, "recorridos", id, "frames") });

const sha256 = async (file) => {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
};

/** The id a person or the server uses for a frame: "<walkthrough>/<file>", served at /api/recorridos/<walkthrough>/frames/<file>. */
export const cuadroId = (walkthroughId, file) => `${walkthroughId}/${file}`;

/** dice of the common language for one change of lib/comparar.mjs; null when the walkthrough did not see it. */
export function diceDe(change) {
  if (change.to === "no_visto") return null;
  if (change.kind === "restriccion") return "informa";
  if (change.verdict === "retroceso") return "retroceso";
  if (change.from === change.to) return "sin_cambio";
  return { terminado: "terminado", en_curso: "avance", bloqueado: "bloqueado", sin_empezar: "no_iniciado" }[change.to] ?? "informa";
}

const AVANCE = { terminado: 100, sin_empezar: 0 };
const ESTADO = {
  sin_empezar: "sin empezar", en_curso: "en curso", terminado: "terminado", bloqueado: "bloqueado",
  cumplida: "cumplida", pendiente: "pendiente", no_visto: "no visto",
};

function texto(change) {
  const que = change.kind === "restriccion" ? "Restricción" : change.kind === "fuera_de_programa" ? "Trabajo fuera de programa" : change.kind === "frente" ? "Frente" : "Partida";
  const paso = change.from === change.to || change.from === "no_visto" ? ESTADO[change.to] : `de ${ESTADO[change.from]} a ${ESTADO[change.to]}`;
  return change.observed_after ? `${que} ${paso}: ${change.observed_after}` : `${que} ${paso}`;
}

/**
 * aObservaciones(changes, { fuente, privateFrames }) → observations of agente "video", one per change
 * seen in the new walkthrough. A change whose frame is private keeps the observation without a frame.
 */
export function aObservaciones(changes, { fuente, privateFrames = new Set() }) {
  const out = [];
  for (const c of changes) {
    const dice = diceDe(c);
    if (!dice) continue;
    const frame = c.after?.frame && !privateFrames.has(c.after.frame) ? c.after : null;
    const key = JSON.stringify([c.kind, c.front_id, c.item_id, c.constraint_id]);
    out.push({
      id: `obs-video-${createHash("sha256").update(`${fuente.id}|${key}`).digest("hex").slice(0, 10)}`,
      agente: "video",
      fuente_id: fuente.id,
      item_id: c.item_id ?? null,
      front_id: c.front_id ?? null,
      constraint_id: c.constraint_id ?? null,
      dice,
      avance_pct: c.kind === "restriccion" ? null : AVANCE[c.to] ?? null,
      texto: frame ? texto(c) : texto({ ...c, observed_after: null }),
      evidencia: {
        tipo: "cuadro",
        ref: frame ? cuadroId(frame.walkthrough_id, frame.frame) : null,
        cita: frame ? c.observed_after || null : null,
        box: frame?.box ?? null,
        t: frame?.frame_t ?? null,
      },
      confianza: c.confidence,
      recibido_at: fuente.recibido_at,
      simulado: false,
    });
  }
  return out;
}

/**
 * procesar(entrada, ctx) → { fuente, observaciones, pasos, lectura: { front_states, changes } }
 * entrada: { nombre, archivo?, ejemplo?, id?, cuadros_dir? }. `ejemplo: true` reads the committed
 * walkthrough r2. A video whose bytes match r1 or r2 reuses its committed frames, so its reading
 * comes from data/cache/. Otherwise frames are cut into `cuadros_dir` (a temp folder by default).
 * ctx: { obra, ask?, now?, paso? }. The previous walkthrough is always r1.
 */
export async function procesar(entrada, ctx) {
  const { obra, ask = llmAsk, now = () => new Date() } = ctx;
  const pasos = [];
  const paso = (t) => {
    pasos.push({ texto: t });
    ctx.paso?.(t);
  };

  const r1 = committed("r1");
  const r2 = committed("r2");
  let walkthrough;
  if (entrada.ejemplo) {
    walkthrough = r2;
    paso(`Abrí el recorrido de ejemplo: ${r2.frames.length} cuadros, uno cada 2 s.`);
  } else {
    if (!entrada.archivo) throw new Error("El agente de video necesita el archivo del video.");
    const digest = await sha256(entrada.archivo);
    const known = [r1, r2].find((w) => w.sha256 === digest);
    if (known) {
      walkthrough = known;
      paso(`Reconocí el video: es el ${known.label.toLowerCase()} (${known.frames.length} cuadros ya cortados).`);
    } else {
      const id = entrada.id ?? `sub-${digest.slice(0, 8)}`;
      const dir = entrada.cuadros_dir ?? (await fs.mkdtemp(path.join(os.tmpdir(), `video-${id}-`)));
      paso("Cortando el video en cuadros, uno cada 2 s.");
      const frames = await extractFrames(entrada.archivo, dir);
      walkthrough = { id, label: entrada.nombre ?? "Recorrido en video", date: obra.today, file: entrada.nombre, frames, dir };
      paso(`Corté ${frames.length} cuadros.`);
    }
  }

  const fuente = {
    id: `video-${walkthrough.id}`,
    tipo: "video",
    titulo: entrada.nombre ?? walkthrough.file ?? "Recorrido en video",
    recibido_at: now().toISOString(),
    recorrido_id: walkthrough.id,
    simulado: false,
  };

  const before = walkthrough.id === "r1" ? [] : await readWalkthrough({ walkthrough: r1, obra, ask });
  const privateFrames = new Set();
  const after = await readWalkthrough({
    walkthrough, obra, ask, previous_states: before,
    onFrame: ({ frames, observaciones, cuadros = [], fromCache }) => {
      for (const c of cuadros) if (c.private) privateFrames.add(walkthrough.frames.find((f) => f.t === c.t)?.file);
      const privados = cuadros.filter((c) => c.private).length;
      paso(`Leí los cuadros de ${frames[0]} a ${frames.at(-1)} s${fromCache ? " (desde la caché)" : ""}: ${observaciones.length} cosas vistas${privados ? `, ${privados} cuadros privados omitidos` : ""}.`);
    },
  });

  const changes = compareWalkthroughs(before, after);
  const observaciones = aObservaciones(changes, { fuente, privateFrames });
  const cambios = observaciones.filter((o) => !["sin_cambio", "informa"].includes(o.dice)).length;
  paso(`Comparé con el recorrido anterior: ${observaciones.length} observaciones, ${cambios} con cambio de estado.`);
  return { fuente, observaciones, pasos, lectura: { front_states: after, changes } };
}
