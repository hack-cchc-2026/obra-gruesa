// Finds desperfectos in recorrido frames: one model call per frame, cached by image bytes + prompt.
// The model also lists the lookalikes it rejects (shadow, texture, tape) as descartado: true.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ask as llmAsk, hashKey } from "./llm.mjs";
import { normalizeBox } from "./leer.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

/** Demo set: versioned images only. Site photos are stills with no video second, so frame_t is 0. */
export const DEMO = [
  { path: join(HERE, "..", "..", "datos", "fotos", "foto-12.jpg"), frame_t: 0 },
  { path: join(HERE, "..", "..", "datos", "fotos", "foto-03.jpg"), frame_t: 0 },
  { path: join(HERE, "..", "..", "datos", "fotos", "foto-01.jpg"), frame_t: 0 },
  { path: join(HERE, "..", "data", "recorridos", "r1", "frames", "t002.jpg"), frame_t: 2 },
  { path: join(HERE, "..", "data", "recorridos", "r1", "frames", "t003.jpg"), frame_t: 4 },
];

export const TIPOS = ["electrico_expuesto", "terminacion_pendiente", "orden_aseo", "seguridad", "fisura"];
export const CONFIANZAS = ["alta", "media", "baja"];
// DS 594 art. 11: "Los lugares de trabajo deberán mantenerse en buenas condiciones de orden y limpieza"
// (bcn.cl/2f6pf). Only norms in this list may be cited.
export const NORMAS = ["DS 594, art. 11 (orden y limpieza)"];

export const SYSTEM = `Eres un inspector de calidad y seguridad que revisa cuadros de un recorrido en video de una obra
de terminaciones en Chile. Para cada cuadro buscas desperfectos que un profesional de la construcción
anotaría en su libro de obra. Respondes en español, con frases cortas y concretas.

Tipos (tipo):
- "electrico_expuesto": caja eléctrica sin tapa o sin artefacto, cables sueltos o a la vista, cable
  cruzando el piso.
- "terminacion_pendiente": trabajo de terminación sin hacer o mal hecho: falta guardapolvo, pintura
  manchada o incompleta, remate faltante.
- "orden_aseo": escombros, restos de material, basura o herramientas tiradas en el piso de trabajo.
- "seguridad": riesgo para las personas: herramientas o material en una vía de tránsito (escalera,
  pasillo), borde sin protección, objeto que puede caer.
- "fisura": grieta real en muro, cielo o piso.

Reglas:
1. Solo lo que se ve. Si dudas, no lo reportes como desperfecto.
2. confianza "alta" solo cuando un profesional de obra estaría de acuerdo a simple vista. "media" si
   se ve pero el cuadro no basta para confirmarlo. "baja" si es solo una sospecha.
3. Nunca inventes fisuras. Una línea en un muro puede ser una sombra, el borde de un reflejo, una
   textura, una cinta o una junta. Si no es claramente una grieta, no es fisura.
4. Además de los desperfectos, lista los parecidos que descartas: lo que a primera vista parece un
   desperfecto pero no lo es (la sombra curva de un tragaluz que parece una fisura, una textura, una
   cinta de enmascarar, una protección puesta a propósito). Repórtalos con descartado: true, el tipo
   que parecían y en razon por qué no lo son. Los desperfectos reales llevan descartado: false y en
   razon por qué sí lo son.
5. norma: solo si estás seguro de que aplica, y solo una de esta lista: ${NORMAS.map((n) => `"${n}"`).join(", ")}.
   En cualquier otro caso, null. No cites otras normas.
6. Algunos cuadros muestran dormitorios con objetos personales. Describe solo la obra (muros, cajas,
   piso, cables) y nunca los objetos personales ni a las personas.
7. box: [x, y, w, h] en fracciones del ancho y del alto del cuadro (0 a 1), con el origen arriba a la
   izquierda. La caja cubre todo el desperfecto (todas las cajas sin tapa, todo el cable); mejor un poco
   más grande que cortar la evidencia.
8. Una entrada por desperfecto. Varias cajas sin tapa juntas en un mismo muro son una sola entrada.
9. Un cuadro sin desperfectos ni parecidos lleva la lista vacía.`;

export const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["visto", "hallazgos"],
  properties: {
    visto: { type: "string", description: "Lo que muestra el cuadro, antes de decidir" },
    hallazgos: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["tipo", "descripcion", "box", "confianza", "descartado", "razon", "norma"],
        properties: {
          tipo: { type: "string", enum: TIPOS },
          descripcion: { type: "string" },
          box: { type: "array", items: { type: "number" } },
          confianza: { type: "string", enum: CONFIANZAS },
          descartado: { type: "boolean" },
          razon: { type: "string" },
          norma: { type: ["string", "null"], enum: [...NORMAS, null] },
        },
      },
    },
  },
};

/**
 * @param {{ frames: {path: string, frame_t: number, private?: boolean}[], contexto?: string, ask?: Function }} input
 * @returns {Promise<{frame: string, frame_t: number, box: number[], tipo: string, descripcion: string,
 *   confianza: string, descartado: boolean, razon: string, norma: string|null}[]>}
 */
export async function detectarDesperfectos({ frames, contexto, ask = llmAsk }) {
  const out = [];
  for (const { path, frame_t, private: isPrivate } of frames) {
    if (isPrivate) continue;
    const prompt = [
      contexto ? `Contexto de la obra: ${contexto}` : null,
      `Cuadro del segundo ${frame_t} del recorrido. Busca desperfectos y los parecidos que descartas.`,
    ].filter(Boolean).join("\n\n");
    let imageBytes;
    try {
      imageBytes = readFileSync(path);
    } catch (err) {
      throw new Error(err?.code === "ENOENT"
        ? `No existe la imagen: ${basename(path)}`
        : `No se puede leer la imagen: ${basename(path)}`);
    }
    const bytes = createHash("sha256").update(imageBytes).digest("hex").slice(0, 16);
    const answer = await ask({
      system: SYSTEM, prompt, images: [path], schema: SCHEMA,
      cacheKey: `desperfectos-${hashKey(SYSTEM, SCHEMA, prompt, bytes)}`,
    });
    out.push(...normalizeHallazgos(answer?.hallazgos ?? [], path, frame_t));
  }
  return out;
}

/** Drops entries with an unknown tipo or no usable box; coerces the rest to the contract. */
export function normalizeHallazgos(raw, frame, frame_t) {
  const out = [];
  for (const h of raw) {
    const box = normalizeBox(h.box);
    if (!TIPOS.includes(h.tipo) || !box) continue;
    out.push({
      frame, frame_t, box, tipo: h.tipo,
      descripcion: String(h.descripcion || "").trim(),
      confianza: CONFIANZAS.includes(h.confianza) ? h.confianza : "baja",
      descartado: h.descartado === true,
      razon: String(h.razon || "").trim(),
      norma: NORMAS.includes(h.norma) ? h.norma : null,
    });
  }
  return out;
}
