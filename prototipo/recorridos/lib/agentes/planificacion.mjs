// Day plan agent. Simulated: any plan sheet is read as the example plan of Monday 21 December. It
// hands over the planned partidas, and one observation per partida that says it is planned today.
import { bitacora, contar, ejemplo, fuenteSubida, informa } from "./simulado.mjs";

export const agente = {
  tipo: "planificacion",
  nombre: "Agente planificación del día",
  descripcion: "Lee la planificación del día: qué partidas se planificaron y con qué meta.",
  acepta: [".xlsx", ".xls", ".csv", ".pdf"],
  usa_modelo: false,
  simulado: true,
};

/** procesar(entrada, ctx) → { fuente, planificacion, observaciones, pasos }; planificacion as in FUENTES.md. */
export async function procesar(entrada, ctx) {
  const { paso, pasos } = bitacora(ctx);
  const set = await ejemplo();
  const base = set.fuentes.find((f) => f.tipo === "planificacion");
  const fuente = fuenteSubida(base, entrada, ctx, "Planificación del día");
  const planificacion = { ...set.planificacion, fuente_id: fuente.id };
  paso(`Recibí la planificación ${fuente.archivo} del ${planificacion.fecha}.`);

  const observaciones = planificacion.items.map((p) =>
    informa(agente.tipo, fuente, {
      sufijo: p.item_id.toLowerCase(),
      item_id: p.item_id,
      tipo: "fila",
      texto: `Planificada para hoy: ${p.meta}.`,
    }),
  );
  paso(`Partidas planificadas: ${contar(observaciones)}.`);
  return { fuente, planificacion, observaciones, pasos };
}
