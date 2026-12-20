// Plan sheet agent. Simulated: the example sheet A-02 covers the fronts of the 2nd floor; it informs
// which fronts the sheet shows and says nothing about progress. Any other sheet is listed without
// observations.
import path from "node:path";
import { bitacora, contar, ejemplo, fuenteSubida, idSubida, informa, slug } from "./simulado.mjs";

export const agente = {
  tipo: "plano",
  nombre: "Agente planos",
  descripcion: "Lee las láminas de planos y reconoce los frentes que muestran.",
  acepta: [".pdf", ".dwg", ".dxf"],
  usa_modelo: false,
  simulado: true,
};

const LECTURA = { lamina: "A-02", piso: "2" };

export async function procesar(entrada, ctx) {
  const { paso, pasos } = bitacora(ctx);
  const base = (await ejemplo()).fuentes.find((f) => f.tipo === "plano");
  const archivo = path.basename(entrada.nombre || base.archivo);
  paso(`Recibí el plano ${archivo}.`);

  if (!entrada.ejemplo && archivo !== base.archivo) {
    const fuente = {
      id: idSubida("plano", archivo, ctx),
      tipo: "plano",
      formato: null,
      titulo: `Plano · ${archivo}`,
      recibido_at: ctx.now().toISOString(),
      archivo,
      resumen: "Plano recibido. Lectura simulada: todavía no reconozco los frentes de esta lámina.",
      simulado: true,
    };
    paso("No reconozco los frentes de la lámina: 0 observaciones.");
    return { fuente, observaciones: [], pasos };
  }

  const fuente = fuenteSubida(base, entrada, ctx, "Plano");
  const frentes = (ctx.obra?.fronts ?? []).filter((f) => f.floor === LECTURA.piso);
  const observaciones = frentes.map((f) =>
    informa(agente.tipo, fuente, {
      sufijo: f.id.toLowerCase(),
      front_id: f.id,
      texto: `La lámina ${LECTURA.lamina} muestra el frente ${f.name}.`,
    }),
  );
  paso(`Leí la lámina ${LECTURA.lamina}: ${contar(observaciones)}.`);
  return { fuente, observaciones, pasos };
}
