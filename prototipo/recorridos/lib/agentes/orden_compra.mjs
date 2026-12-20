// Purchase order agent. Simulated: any PDF order is read as OC-0412 of the example set, which informs
// the material restriction of the staircase cladding; it says nothing about progress.
import { bitacora, contar, ejemplo, fuenteSubida, informa } from "./simulado.mjs";

export const agente = {
  tipo: "orden_compra",
  nombre: "Agente órdenes de compra",
  descripcion: "Lee las órdenes de compra: qué material llega, para qué partida y cuándo.",
  acepta: [".pdf"],
  usa_modelo: false,
  simulado: true,
};

const LECTURA = { item_id: "P02", constraint_id: "R01", numero: "OC-0412" };

export async function procesar(entrada, ctx) {
  const { paso, pasos } = bitacora(ctx);
  const base = (await ejemplo()).fuentes.find((f) => f.tipo === "orden_compra");
  const fuente = fuenteSubida(base, entrada, ctx, "Orden de compra");
  if (!entrada.ejemplo) {
    fuente.resumen = `Datos de ejemplo (${LECTURA.numero}), no extraídos de tu archivo: ${base.resumen}`;
  }
  paso(`Recibí la orden de compra ${fuente.archivo}.`);
  const observaciones = [
    informa(agente.tipo, fuente, {
      sufijo: LECTURA.item_id.toLowerCase(),
      item_id: LECTURA.item_id,
      constraint_id: LECTURA.constraint_id,
      texto: `${LECTURA.numero}: ${base.resumen}`,
    }),
  ];
  paso(`Leí la ${LECTURA.numero}: informa la restricción ${LECTURA.constraint_id}, ${contar(observaciones)}.`);
  return { fuente, observaciones, pasos };
}
