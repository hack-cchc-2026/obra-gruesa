// Gantt agent. Simulated: any schedule file is read as the program of obra.json. It informs the
// partidas the Gantt has running today, with their dates and reported progress; it does not say
// progress itself.
import { bitacora, contar, ejemplo, fuenteSubida, informa } from "./simulado.mjs";

export const agente = {
  tipo: "gantt",
  nombre: "Agente carta Gantt",
  descripcion: "Lee la carta Gantt: qué partidas tocan hoy y con qué fechas.",
  acepta: [".xlsx", ".xls", ".csv", ".mpp"],
  usa_modelo: false,
  simulado: true,
};

const dia = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-CL", { day: "numeric", month: "short", timeZone: "UTC" });

export async function procesar(entrada, ctx) {
  const { paso, pasos } = bitacora(ctx);
  const base = (await ejemplo()).fuentes.find((f) => f.tipo === "gantt");
  const fuente = fuenteSubida(base, entrada, ctx, "Carta Gantt");
  const items = ctx.obra?.items ?? [];
  const hoy = ctx.obra?.today;
  paso(`Recibí la carta Gantt ${fuente.archivo}: ${items.length} partidas.`);

  const enCurso = hoy ? items.filter((i) => i.start <= hoy && hoy <= i.end) : [];
  const observaciones = enCurso.map((i) =>
    informa(agente.tipo, fuente, {
      sufijo: i.id.toLowerCase(),
      item_id: i.id,
      front_id: i.front_id ?? null,
      tipo: "fila",
      texto: `La Gantt programa ${i.name} del ${dia(i.start)} al ${dia(i.end)}` +
        (i.reported_progress == null ? "." : `; avance informado ${i.reported_progress} %.`),
    }),
  );
  paso(`Partidas que la Gantt tiene en curso hoy: ${contar(observaciones)}.`);
  return { fuente, observaciones, pasos };
}
