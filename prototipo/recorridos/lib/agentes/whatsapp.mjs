// WhatsApp agent: reads the site chat (text, photos and audio with a transcript). Simulated: any chat
// upload is read as the example chat of FUENTES.md.
import path from "node:path";
import { desdeEvidencia } from "./observacion.mjs";
import { bitacora, contar, ejemplo, idSubida, nombrePila } from "./simulado.mjs";

export const agente = {
  tipo: "whatsapp",
  nombre: "Agente WhatsApp",
  descripcion: "Lee el chat de la obra: texto, fotos y audios.",
  acepta: [".txt", ".zip", ".opus", ".ogg", ".m4a"],
  usa_modelo: false,
  simulado: true,
};

const RECIBI = { texto: "el mensaje", foto: "la foto", audio: "el audio" };

/**
 * procesar(entrada, ctx) → { fuente, mensajes, observaciones, pasos }.
 * fuente is the chat; mensajes are its messages as /api/fuentes lists them, and each observation's
 * fuente_id points at one message.
 */
export async function procesar(entrada, ctx) {
  const { paso, pasos } = bitacora(ctx);
  const set = await ejemplo();
  const archivo = entrada.ejemplo ? null : path.basename(entrada.nombre || "chat.txt");
  // Each upload gets its own chat id, and its messages and observations hang from it, so two uploads
  // never share ids. The example run keeps the example ids.
  const chatId = archivo ? idSubida("wsp-chat", archivo, ctx) : "wsp-chat-ejemplo";
  const origen = set.fuentes.filter((f) => f.tipo === "whatsapp");
  const mensajes = origen.map((f) => (archivo ? { ...f, id: `${f.id}-${chatId}`, archivo } : f));
  paso(`Abrí el chat «${mensajes[0]?.chat ?? "sin nombre"}»: ${mensajes.length} mensajes.`);

  const observaciones = [];
  for (const [i, m] of mensajes.entries()) {
    const propias = set.evidencias
      .filter((e) => e.fuente_id === origen[i].id)
      .map((e) => {
        const o = desdeEvidencia(archivo ? { ...e, id: `${e.id}-${chatId}`, fuente_id: m.id } : e, m);
        return { ...o, evidencia: { ...o.evidencia, cita: o.evidencia.cita ?? m.texto ?? null } };
      });
    const quien = nombrePila(ctx.obra, m.autor_id);
    const transcribi = m.formato === "audio" ? ", transcribí" : "";
    paso(`Recibí ${RECIBI[m.formato] ?? "el mensaje"} de ${quien}${transcribi}, ${contar(propias)}.`);
    observaciones.push(...propias);
  }

  const ultimo = mensajes.at(-1);
  const fuente = {
    id: chatId,
    tipo: "whatsapp",
    formato: null,
    titulo: `WhatsApp · ${ultimo?.chat ?? "chat de la obra"}`,
    recibido_at: archivo ? ctx.now().toISOString() : ultimo?.recibido_at ?? ctx.now().toISOString(),
    archivo,
    resumen: `${mensajes.length} mensajes, ${observaciones.length} con avance de alguna partida`,
    simulado: true,
  };
  paso(`Listo: ${observaciones.length} observaciones del chat.`);
  return { fuente, mensajes, observaciones, pasos };
}
