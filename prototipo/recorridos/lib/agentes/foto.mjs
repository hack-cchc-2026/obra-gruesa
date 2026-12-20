// Site photo agent: a loose photo of the site. Simulated: the example photo carries a light reading
// of P01; any other photo is listed without observations.
import path from "node:path";
import { desdeEvidencia } from "./observacion.mjs";
import { bitacora, contar, ejemplo, fuenteSubida, idSubida, slug } from "./simulado.mjs";

export const agente = {
  tipo: "foto",
  nombre: "Agente fotos de obra",
  descripcion: "Mira las fotos sueltas de la obra y reconoce la partida.",
  acepta: [".jpg", ".jpeg", ".png", ".heic", ".webp"],
  usa_modelo: false,
  simulado: true,
};

export async function procesar(entrada, ctx) {
  const { paso, pasos } = bitacora(ctx);
  const set = await ejemplo();
  const base = set.fuentes.find((f) => f.tipo === "foto");
  const archivo = path.basename(entrada.nombre || base.archivo);
  const conocida = entrada.ejemplo || archivo === base.archivo;
  paso(`Recibí la foto ${archivo}.`);

  if (!conocida) {
    const fuente = {
      id: idSubida("foto", archivo, ctx),
      tipo: "foto",
      formato: null,
      titulo: `Foto de obra · ${archivo}`,
      recibido_at: ctx.now().toISOString(),
      archivo,
      resumen: "Foto recibida. Lectura simulada: no reconozco la partida en esta foto.",
      simulado: true,
    };
    paso("No reconozco la partida en la foto: 0 observaciones.");
    return { fuente, observaciones: [], pasos };
  }

  const fuente = fuenteSubida(base, entrada, ctx, "Foto de obra");
  const observaciones = set.evidencias
    .filter((e) => e.fuente_id === base.id)
    .map((e) => desdeEvidencia(fuente.id === base.id ? e : { ...e, id: `${e.id}-${fuente.id}`, fuente_id: fuente.id }, fuente));
  paso(`Miré la foto: ${contar(observaciones)}.`);
  return { fuente, observaciones, pasos };
}
