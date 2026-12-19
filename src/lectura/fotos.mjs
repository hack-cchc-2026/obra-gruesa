// Reads one site photo into a novedad: which frente, which partida, what happened. The image alone
// is ambiguous, so the author, the time, the author's fronts and the programa go in as context.
import { basename, isAbsolute, join } from "node:path";
import { PHOTO_DIR } from "../store/seed.mjs";
import { ask, hashKey } from "./llm.mjs";

export const ASK_BELOW = 0.6;

const SYSTEM = `Eres el lector de fotos de la torre de control de una obra de terminaciones en Chile.
Te llega una foto del grupo de WhatsApp de terreno, casi siempre sin texto. Debes decir en qué frente
se tomó, a qué partida del programa corresponde (o ninguna) y qué muestra, para la oficina técnica.

Cómo razonar:
1. Mira la foto: el tipo de recinto (escalera, hall con baranda, pieza, pasarela, patio, acceso), los
   materiales, las herramientas y el estado de las terminaciones.
2. Cruza con el contexto: quién la mandó, a qué hora y en qué frentes trabaja. Un capataz casi siempre
   manda fotos de sus frentes y de sus partidas en curso ese día (marcadas [del autor]): si la foto
   muestra el oficio de una de esas partidas (pintura, madera, electricidad, aseo), parte de la
   hipótesis de que es esa partida en su frente, y descártala solo si la foto la contradice. Piezas,
   halls y oficinas se parecen mucho entre sí desde adentro. El jefe de obra recorre todos los
   frentes, así que su autoría no ayuda a ubicar la foto.
3. Elige el frente que mejor calza. La partida solo si la foto muestra trabajo de esa partida (avance,
   material para ella o el frente listo para ella); si no, item_id = null.

Confianza honesta (0 a 1): es la probabilidad de que el frente sea el correcto.
- 0.8 o más: el recinto se reconoce sin dudas en la foto.
- 0.6 a 0.8: la foto y el contexto apuntan al mismo frente.
- Menos de 0.6: la foto podría ser de otro frente (piezas parecidas, vista parcial, mucho encuadre de
  ventana o de puerta, nada propio del recinto). Entonces escribe una pregunta corta para el autor, en
  español de Chile, tuteando, que nombre el frente que crees y pregunte qué se hizo. Ejemplo: "¿Esta foto
  es del dormitorio 3? ¿Se hizo algo ahí hoy?". No uses ids como F03 o P02 en la pregunta.
Es mejor preguntar que afirmar con seguridad un frente equivocado.

role: "avance" si muestra trabajo hecho o en curso de una partida; "material" si muestra material
llegado o acopiado; "problema" si muestra algo que impide trabajar; "contexto" si no muestra trabajo
de ninguna partida.
what_happened: una frase corta en español, sin ids, con las palabras de obra (frente, partida,
revestimiento, acopio, primera mano, aseo).`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["seen", "front_id", "item_id", "role", "what_happened", "confidence", "question"],
  properties: {
    seen: { type: "string", description: "Lo que se ve en la foto, antes de decidir" },
    front_id: { type: "string" },
    item_id: { type: ["string", "null"] },
    role: { type: "string", enum: ["avance", "material", "problema", "contexto"] },
    what_happened: { type: "string" },
    confidence: { type: "number" },
    question: { type: ["string", "null"] },
  },
};

/**
 * @param {{ file: string, fronts: object[], items: object[], author?: object, at?: string, text?: string }} input
 * `file` is a photo name in prototipo/datos/fotos/ or an absolute path; `text` is an optional caption.
 */
export async function readPhoto({ file, fronts, items, author = null, at = null, text = "" }) {
  const path = isAbsolute(file) ? file : join(PHOTO_DIR, basename(file));
  const prompt = [
    contextBlock({ fronts, items, author, at }),
    text ? `Texto que acompaña la foto: "${text}"` : "La foto viene sin texto.",
    `Foto: ${basename(path)}`,
  ].join("\n\n");
  const answer = await ask({
    system: SYSTEM, prompt, images: [path], schema: SCHEMA,
    cacheKey: `foto-${basename(path).replace(/\.\w+$/, "")}-${hashKey(SYSTEM, SCHEMA, basename(path), author?.id, at, text)}`,
  });
  return normalizePhoto(answer, fronts, items);
}

export function normalizePhoto(answer, fronts, items) {
  const front = fronts.find((f) => f.id === answer.front_id) || null;
  const itemOk = items.some((i) => i.id === answer.item_id);
  const confidence = Math.max(0, Math.min(1, Number(answer.confidence) || 0));
  let question = confidence < ASK_BELOW ? answer.question : null;
  if (confidence < ASK_BELOW && !question) {
    question = front ? `¿Esta foto es de ${front.name.toLowerCase()}? ¿Qué se hizo ahí?` : "¿De qué frente es esta foto?";
  }
  return {
    front_id: front ? front.id : null,
    item_id: itemOk ? answer.item_id : null,
    role: answer.role,
    what_happened: answer.what_happened,
    confidence,
    question,
  };
}

/** Shared context for the readers: author, local time, fronts and programa. */
export function contextBlock({ fronts, items, author, at }) {
  const lines = [];
  if (author) {
    const where = (author.front_ids || []).length >= fronts.length
      ? "todos los frentes"
      : (author.front_ids || []).map((id) => frontLabel(fronts, id)).join("; ");
    lines.push(`Autor: ${author.name}, ${author.role_label || author.role}${author.specialty ? ` de ${author.specialty.toLowerCase()}` : ""}. Trabaja en: ${where}.`);
  }
  if (at) lines.push(`Enviado: ${localTime(at)} (hora de Chile).`);
  lines.push("Frentes de la obra:");
  for (const f of fronts) lines.push(`- ${f.id}: ${f.name} (piso ${f.floor}). ${f.description}`);
  lines.push("Programa (partidas):");
  for (const i of items) {
    const mine = author && i.foreman_id === author.id ? " [del autor]" : "";
    lines.push(`- ${i.id}: ${i.name}; frente ${i.front_id}; ${i.specialty}; del ${i.start} al ${i.end}${i.status ? `; ${i.status}` : ""}${mine}`);
  }
  return lines.join("\n");
}

function frontLabel(fronts, id) {
  const f = fronts.find((x) => x.id === id);
  return f ? `${f.id} ${f.name}` : id;
}

export function localTime(iso) {
  return new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago", weekday: "long", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date(iso));
}
