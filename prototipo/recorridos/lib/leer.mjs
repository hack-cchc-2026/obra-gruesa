// Reads a recorrido: frames go to the model in batches with the obra and the last known states, and
// the observations are aggregated into one front_state per (kind, front_id, item_id, constraint_id).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ask as llmAsk, calls, hashKey } from "./llm.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
// The next prompt can use this context without putting it in the serialized states.
const privatePromptContext = new WeakMap();
export const BATCH_SIZE = 8;

const KINDS = ["partida", "restriccion", "fuera_de_programa", "frente"];
const WORK_STATES = ["sin_empezar", "en_curso", "terminado", "bloqueado"];
const CONSTRAINT_STATES = ["cumplida", "pendiente"];

export const SYSTEM = `Eres el lector de recorridos en video de una obra de terminaciones en Chile (remodelación de una casa).
El jefe de obra grabó un recorrido con el teléfono. Te llegan cuadros en orden, uno cada 2 s, con su
segundo. Para cada cuadro dices en qué frente está y qué se ve del estado de las partidas, de las
restricciones y de otros trabajos.

Reglas:
1. Solo lo que se ve. No deduzcas avance por el programa ni por lo que debería haber pasado. Un cuadro
   movido o que no muestra nada útil no lleva observaciones.
2. Ubica cada cuadro en un frente (null si no se sabe). El recorrido es continuo: el cuadro siguiente
   suele estar en el mismo frente o en uno vecino. Parte desde el último frente del lote anterior.
3. Una observación por cosa vista en un cuadro. Si la misma cosa se ve en varios cuadros, repórtala en
   cada uno con su confianza: después se elige el mejor cuadro. Si un cuadro muestra dos frentes (la
   pasarela y el hall, el acceso y la escalera), separa lo que se ve en cada uno. Tipos (kind):
   - "partida": trabajo de una partida del programa. state: "sin_empezar" (no se ve intervención),
     "en_curso" (a medio hacer), "terminado" (se ve hecha), "bloqueado" (algo impide hacerla).
   - "restriccion": evidencia de una restricción de la lista, con item_id de su partida y front_id
     del lugar donde se ve. state: "cumplida" o "pendiente". Ejemplos: madera nueva para peldaños
     acopiada en el patio → R01 cumplida; patio sin madera nueva → R01 pendiente; dormitorio 2 con
     pintura y piso terminados → R06 cumplida; con piso a medio hacer o escombros → R06 pendiente.
   - "fuera_de_programa": trabajo de terminación visible que no calza con ninguna partida del frente
     donde se ve. Ejemplo típico: el piso de un frente que no tiene partida de pisos ni de retiro de
     protección, cubierto con diarios o cartón, con escombros o recién instalado. item_id y constraint_id
     null; state con la escala de partida (piso cubierto o sin terminar: "sin_empezar"; piso nuevo
     limpio: "terminado"). Si el último estado conocido trae uno, repórtalo con la misma clave.
   - "frente": estado general de un frente sin trabajo de partida a la vista, por ejemplo un
     dormitorio amoblado y terminado (state "terminado").
   Cómo leer el estado:
   - Partida de retiro (de un revestimiento, de una protección): "sin_empezar" si lo que hay que
     retirar sigue puesto; "terminado" si ya no está y se ve lo de abajo. No confundas el material
     antiguo que se va a retirar con el nuevo: un revestimiento que se ve existente y gastado es el
     antiguo.
   - Partida de revestimiento o instalación: "sin_empezar" si no hay material nuevo puesto. Una base
     gris o de hormigón a la vista no es material nuevo, aunque se vea clara.
   - En cada frente que recorras mira también el piso: si el frente no tiene partida de pisos, un
     piso protegido, en obra o recién instalado es "fuera_de_programa".
   - Focos empotrados: un foco instalado tiene lámpara (aro claro o luz); una caja o un hueco oscuro
     sin lámpara es "sin_empezar".
   - Material en obra: cuenta el material nuevo para la partida (tablas limpias, de largo parejo,
     apiladas); restos, despuntes o escombros de madera no cuentan.
4. Los dormitorios amoblados (cama, ropa, objetos personales) son privados: marca el cuadro con
   private: true y repórtalos solo como kind "frente", sin describir objetos personales.
5. observed: una frase corta y concreta en español, lo que se ve, sin ids. Ejemplos: "Peldaños grises
   sin revestimiento", "Pila de tablas de madera clara junto al portón", "Puertas del hall pintadas
   verde-gris".
6. box: [x, y, w, h] en fracciones del ancho y del alto del cuadro (0 a 1), con el origen arriba a la
   izquierda. Los cuadros son verticales (720 × 1280): y = 0.5 es la mitad de la altura. La caja puede
   ser aproximada, pero debe cubrir toda la evidencia (todos los peldaños, toda la pila de madera, los
   focos del cielo, las puertas completas, toda el área de piso protegido); mejor un poco más grande que cortar la evidencia. null solo
   para kind "frente".
7. confidence de 0 a 1: la probabilidad de que el frente y el estado sean correctos. Cuadro movido,
   oscuro o vista parcial: menos de 0.6.
8. El último estado conocido te dice qué mirar y con qué claves (kind, frente, partida, restricción)
   reportar lo mismo para poder comparar. Pero el estado lo decide lo que se ve hoy.`;

const nullableString = { type: ["string", "null"] };
export const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["frames", "observations"],
  properties: {
    frames: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["t", "seen", "front_id", "private"],
        properties: {
          t: { type: "number" },
          seen: { type: "string", description: "Lo que muestra el cuadro, antes de decidir" },
          front_id: nullableString,
          private: { type: "boolean" },
        },
      },
    },
    observations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["frame_t", "kind", "front_id", "item_id", "constraint_id", "state", "observed", "box", "confidence"],
        properties: {
          frame_t: { type: "number" },
          kind: { type: "string", enum: KINDS },
          front_id: { type: "string" },
          item_id: nullableString,
          constraint_id: nullableString,
          state: { type: "string", enum: [...WORK_STATES, ...CONSTRAINT_STATES] },
          observed: { type: "string" },
          box: { type: ["array", "null"], items: { type: "number" } },
          confidence: { type: "number" },
        },
      },
    },
  },
};

/**
 * @param {{ walkthrough: { id: string, date?: string, dir?: string, frames: {t: number, file: string}[] },
 *   obra: object, previous_states?: object[], onFrame?: (batch: object) => void, ask?: Function }} input
 * `walkthrough.dir` is the frames folder; it defaults to data/recorridos/<id>/frames.
 */
export async function readWalkthrough({ walkthrough, obra, previous_states = [], onFrame = () => {}, ask = llmAsk }) {
  const dir = walkthrough.dir || join(HERE, "..", "data", "recorridos", walkthrough.id, "frames");
  const date = walkthrough.date || obra.today;
  const context = contextBlock(obra, previous_states, date);
  const frameInfos = [];
  const observations = [];

  for (let i = 0; i < walkthrough.frames.length; i += BATCH_SIZE) {
    const batch = walkthrough.frames.slice(i, i + BATCH_SIZE);
    const prompt = [
      context,
      continuityLine(frameInfos, obra),
      "Cuadros de este lote (segundo del video: archivo):",
      ...batch.map((f) => `- t = ${f.t} s: ${f.file}`),
    ].join("\n\n");
    const images = batch.map((f) => join(dir, f.file));
    const frameHashes = images.map((p) => createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 16));
    const callsBefore = calls.length;
    const answer = await ask({
      agent: "video", system: SYSTEM, prompt, images, schema: SCHEMA,
      cacheKey: `lectura-${hashKey(SYSTEM, SCHEMA, prompt, frameHashes)}`,
    });
    const newCalls = calls.slice(callsBefore);
    const fromCache = newCalls.length > 0 && newCalls.every((call) => call.path === "cache");
    const ts = new Set(batch.map((f) => f.t));
    const infos = (answer.frames || []).filter((f) => ts.has(f.t));
    const obs = normalizeObservations(answer.observations || [], obra, ts);
    const privateTs = new Set(infos.filter((f) => f.private).map((f) => f.t));
    frameInfos.push(...infos);
    observations.push(...obs);
    await onFrame({
      frames: batch.map((f) => f.t),
      observaciones: obs.map((o) => privateTs.has(o.frame_t) ? { ...o, observed: "" } : o),
      cuadros: infos,
      fromCache,
    });
  }
  return aggregate({ walkthrough, obra, date, frameInfos, observations });
}

/** Drops observations with unknown ids or a state that does not fit their kind; fills derived ids. */
export function normalizeObservations(raw, obra, frameTs) {
  const fronts = new Set(obra.fronts.map((f) => f.id));
  const items = new Map(obra.items.map((i) => [i.id, i]));
  const constraints = new Map(obra.constraints.map((c) => [c.id, c]));
  const out = [];
  for (const o of raw) {
    if (!KINDS.includes(o.kind) || !frameTs.has(o.frame_t)) continue;
    let front_id = fronts.has(o.front_id) ? o.front_id : null;
    let item_id = null;
    let constraint_id = null;
    if (o.kind === "partida") {
      const item = items.get(o.item_id);
      if (!item || !WORK_STATES.includes(o.state)) continue;
      item_id = item.id;
      front_id = item.front_id;
    } else if (o.kind === "restriccion") {
      const c = constraints.get(o.constraint_id);
      if (!c || !CONSTRAINT_STATES.includes(o.state)) continue;
      constraint_id = c.id;
      item_id = c.item_id;
      front_id ??= items.get(c.item_id)?.front_id ?? null;
    } else if (!WORK_STATES.includes(o.state)) continue;
    if (!front_id) continue;
    out.push({
      frame_t: o.frame_t, kind: o.kind, front_id, item_id, constraint_id, state: o.state,
      observed: String(o.observed || "").trim(),
      box: o.kind === "frente" ? null : normalizeBox(o.box),
      confidence: clamp01(Number(o.confidence) || 0),
    });
  }
  return out;
}

export function normalizeBox(box) {
  if (!Array.isArray(box) || box.length !== 4 || box.some((v) => !Number.isFinite(v))) return null;
  const x = clamp01(box[0]);
  const y = clamp01(box[1]);
  const w = Math.min(clamp01(box[2]), 1 - x);
  const h = Math.min(clamp01(box[3]), 1 - y);
  if (w <= 0 || h <= 0) return null;
  return [x, y, w, h].map((v) => Math.round(v * 1000) / 1000);
}

export function stateKey(s) {
  return [s.kind, s.front_id, s.item_id ?? null, s.constraint_id ?? null].join("|");
}

export function statesForStorage(states) {
  const privateObserved = privatePromptContext.get(states);
  if (!privateObserved) return states;
  return states.map((state) => {
    const observed = privateObserved.get(stateKey(state));
    return observed === undefined ? state : { ...state, _prompt_observed: observed };
  });
}

/**
 * One front_state per key. The state is the one of the most confident observation; the frame shown is
 * the most confident observation with that state not marked private. Partidas active on `date` that
 * never appear, and frentes with no row at all, become `no_visto`.
 */
export function aggregate({ walkthrough, obra, date, frameInfos, observations }) {
  const privateTs = new Set(frameInfos.filter((f) => f.private).map((f) => f.t));
  const fileByT = new Map(walkthrough.frames.map((f) => [f.t, f.file]));
  const groups = new Map();
  for (const o of observations) {
    const k = stateKey(o);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  }

  const seen = [];
  const privateObserved = new Map();
  for (const [key, group] of groups) {
    const byConfidence = [...group].sort((a, b) => b.confidence - a.confidence || a.frame_t - b.frame_t);
    const state = byConfidence[0].state;
    const evidence = byConfidence.find((o) => o.state === state && !privateTs.has(o.frame_t));
    const best = evidence ?? byConfidence[0];
    if (!evidence && best.observed) privateObserved.set(key, best.observed);
    const row = {
      kind: best.kind, front_id: best.front_id, item_id: best.item_id, constraint_id: best.constraint_id,
      state, observed: evidence?.observed ?? "", frame_t: evidence?.frame_t ?? null,
      frame: fileByT.get(evidence?.frame_t) ?? null, box: evidence?.box ?? null, confidence: best.confidence,
    };
    seen.push({ row, t: best.frame_t });
  }
  seen.sort((a, b) => a.t - b.t || KINDS.indexOf(a.row.kind) - KINDS.indexOf(b.row.kind));
  const rows = seen.map(({ row }) => row);

  const frontName = new Map(obra.fronts.map((f) => [f.id, f.name]));
  const seenItems = new Set(rows.filter((r) => r.kind === "partida").map((r) => r.item_id));
  for (const item of obra.items) {
    if (item.start <= date && date <= item.end && !seenItems.has(item.id)) {
      rows.push(unseen("partida", item.front_id, item.id, frontName.get(item.front_id)));
    }
  }
  const seenFronts = new Set(rows.map((r) => r.front_id));
  for (const f of obra.fronts) {
    if (!seenFronts.has(f.id)) rows.push(unseen("frente", f.id, null, f.name));
  }
  const states = rows.map((r, i) => ({ id: `${walkthrough.id}-${i + 1}`, walkthrough_id: walkthrough.id, ...r }));
  if (privateObserved.size) privatePromptContext.set(states, privateObserved);
  return states;
}

function unseen(kind, front_id, item_id, name) {
  return {
    kind, front_id, item_id, constraint_id: null, state: "no_visto",
    observed: `El recorrido no muestra ${name ? name.toLowerCase() : "este frente"}`,
    frame_t: null, frame: null, box: null, confidence: 1,
  };
}

function contextBlock(obra, previous, date) {
  const frontName = new Map(obra.fronts.map((f) => [f.id, f.name]));
  const lines = [`Obra: ${obra.name}. Fecha del recorrido: ${date}.`, "", "Frentes:"];
  for (const f of obra.fronts) lines.push(`- ${f.id}: ${f.name} (piso ${f.floor}). ${f.description}`);
  lines.push("", "Partidas del programa:");
  for (const i of obra.items) lines.push(`- ${i.id}: ${i.name}; frente ${i.front_id} (${frontName.get(i.front_id)}); ${i.specialty}`);
  lines.push("", "Restricciones:");
  for (const c of obra.constraints) lines.push(`- ${c.id} (partida ${c.item_id}): ${c.description}`);
  lines.push("");
  const seen = previous.filter((s) => s.state !== "no_visto");
  if (!seen.length) lines.push("No hay recorrido anterior.");
  else {
    lines.push("Último estado conocido (recorrido anterior):");
    const privateObserved = privatePromptContext.get(previous);
    for (const s of seen) {
      const ids = [s.item_id, s.constraint_id].filter(Boolean).join(" ");
      const observed = privateObserved?.get(stateKey(s)) ?? s._prompt_observed ?? s.observed;
      lines.push(`- ${s.kind} ${s.front_id}${ids ? ` ${ids}` : ""}: ${s.state}. ${observed}`);
    }
  }
  return lines.join("\n");
}

function continuityLine(frameInfos, obra) {
  const last = frameInfos.at(-1);
  if (!last) return "Este es el primer lote: el recorrido parte aquí.";
  const front = obra.fronts.find((f) => f.id === last.front_id);
  return `Lote anterior: el último cuadro (t = ${last.t} s) estaba en ${front ? `${front.id} ${front.name}` : "un lugar sin frente claro"}: ${last.seen}`;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v)));
}
