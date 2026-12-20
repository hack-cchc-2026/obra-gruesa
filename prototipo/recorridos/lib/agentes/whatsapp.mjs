import path from "node:path";
import { FuenteInvalida } from "../fuentes.mjs";
import { desdeEvidencia } from "./observacion.mjs";
import { bitacora, contar, ejemplo, idSubida, nombrePila } from "./simulado.mjs";

export const agente = {
  tipo: "whatsapp",
  nombre: "Agente WhatsApp",
  descripcion: "Lee mensajes de terreno y chats exportados como texto.",
  acepta: [".txt"],
  usa_modelo: false,
  simulado: false,
};

const RECIBI = { texto: "el mensaje", foto: "la foto", audio: "el audio" };
const clean = (text) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const EXPORT_LINE = /^(?:\[)?\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]\.?\s*m\.?)?(?:\]\s*|\s+-\s+)([^:\n]+):\s*(.*)$/i;

function readMessages(text, actor) {
  const lines = text.replace(/[\u200e\u200f\ufeff]/g, "").split(/\r?\n/);
  const messages = [];
  for (const line of lines) {
    const match = EXPORT_LINE.exec(line);
    if (match) messages.push({ author: match[1].trim(), text: match[2] });
    else if (messages.length && !/^\[?\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}/.test(line)) messages.at(-1).text += `\n${line}`;
  }
  return (messages.length ? messages : [{ author: actor?.name, text }]).map((m) => ({ ...m, text: m.text.trim() }))
    .filter((m) => m.text && !/^(?:<.*(?:omitido|omitted).*?>|\u200e?archivo adjunto)$/i.test(m.text));
}

function report(text, obra, itemId) {
  const words = clean(text);
  const explicitId = /\bP\d+\b/i.exec(text)?.[0].toUpperCase();
  const named = obra.items.filter((i) => words.includes(clean(i.name)));
  const item = obra.items.find((i) => i.id === (itemId || explicitId)) || (named.length === 1 ? named[0] : null);
  if (!item) return null;
  const pct = /\b(\d+(?:[.,]\d+)?)\s*%/.exec(words);
  const parsedProgress = pct ? Number(pct[1].replace(",", ".")) : null;
  const progress = parsedProgress !== null && parsedProgress <= 100 ? Math.round(parsedProgress) : null;
  const missing = /\b(?:no (?:han |ha |hizo |hicieron )?marc\w*|falta\w* (?:la |el )?(?:marcacion|registro de asistencia)|sin (?:marcacion|marcar))\b/.test(words);
  const blocked = missing || /\b(?:bloquead\w*|atras\w*|demora\w*|no (?:lleg\w*|termin\w*|alcanz\w*|(?:qued\w*|est\w*) list[oa]s?)|sin (?:material|terminar)|(?<!\bno )falt[ao]\w*|pendiente)\b/.test(words);
  const incomplete = /\b(?:casi |no (?:(?:esta|estan|quedo|quedaron|se|ha|han|del|todo|totalmente) )*)(?:terminad\w*|list[oa]s?|completad\w*)\b/.test(words);
  const done = !blocked && !incomplete && (progress === 100 || (progress === null && /\b(?:terminad\w*|list[oa]s?|completad\w*)\b/.test(words)));
  const dice = blocked ? "bloqueado" : done ? "terminado" : incomplete || progress !== null || /\bavanc[ea]\w*\b/.test(words) ? "avance" : "informa";
  const avance_pct = done ? 100 : progress === 100 ? null : progress;
  return { item_id: item.id, front_id: item.front_id, dice, avance_pct, ...(missing && { faltan_marcaciones: true }) };
}

function live(entrada, ctx) {
  const { obra } = ctx;
  const actor = obra.actors.find((a) => a.id === entrada.actor_id);
  if (entrada.actor_id != null && !actor) throw new FuenteInvalida("Elige a una persona de la obra.");
  if (entrada.item_id != null && !obra.items.some((i) => i.id === entrada.item_id)) throw new FuenteInvalida("Elige una partida de la obra.");
  const archivo = entrada.contenido != null ? path.basename(entrada.nombre || "chat.txt") : null;
  if (archivo && path.extname(archivo).toLowerCase() !== ".txt") throw new FuenteInvalida("Exporta el chat sin archivos como .txt.");
  const text = archivo ? String(entrada.contenido) : entrada.texto;
  if (typeof text !== "string" || !text.trim() || /[\u0000\ufffd]/.test(text)) throw new FuenteInvalida("Escribe un mensaje o sube un chat de texto válido.");
  const rows = archivo ? readMessages(text, actor) : [{ author: actor?.name, text: text.trim() }];
  if (!rows.length) throw new FuenteInvalida("El chat no contiene mensajes de texto.");
  const id = idSubida("wsp-chat", archivo || "terreno", ctx);
  const recibido_at = ctx.now().toISOString();
  const { paso, pasos } = bitacora(ctx);
  const observaciones = [];
  const mensajes = rows.map(({ author, text }, index) => {
    const sender = obra.actors.find((a) => author && clean(a.name) === clean(author));
    const m = { id: `wsp-${index}-${id}`, tipo: "whatsapp", formato: "texto", titulo: `WhatsApp · ${author || "Terreno"}`,
      autor_id: sender?.id ?? null, recibido_at, archivo, texto: text, simulado: false };
    const reading = report(text, obra, entrada.item_id);
    if (reading) observaciones.push({ id: `obs-whatsapp-${m.id}`, agente: "whatsapp", fuente_id: m.id, ...reading,
      texto: text, evidencia: { tipo: "texto", ref: null, cita: text }, confianza: 0.9, recibido_at, simulado: false });
    return m;
  });
  paso(`Leí ${mensajes.length} mensajes de terreno: ${observaciones.length} con una partida identificada.`);
  const fuente = { id, tipo: "whatsapp", formato: null, titulo: "WhatsApp · Chat de terreno", archivo, recibido_at, simulado: false };
  return { fuente, mensajes, observaciones, pasos };
}

/**
 * procesar(entrada, ctx) → { fuente, mensajes, observaciones, pasos }.
 * fuente is the chat; mensajes are its messages as /api/fuentes lists them, and each observation's
 * fuente_id points at one message.
 */
export async function procesar(entrada, ctx) {
  if (!entrada.ejemplo) return live(entrada, ctx);
  const { paso, pasos } = bitacora(ctx);
  const set = await ejemplo();
  const mensajes = set.fuentes.filter((f) => f.tipo === "whatsapp");
  paso(`Abrí el chat «${mensajes[0]?.chat ?? "sin nombre"}»: ${mensajes.length} mensajes.`);

  const observaciones = [];
  for (const m of mensajes) {
    const propias = set.evidencias
      .filter((e) => e.fuente_id === m.id)
      .map((e) => {
        const o = desdeEvidencia(e, m);
        return { ...o, evidencia: { ...o.evidencia, cita: o.evidencia.cita ?? m.texto ?? null } };
      });
    const quien = nombrePila(ctx.obra, m.autor_id);
    const transcribi = m.formato === "audio" ? ", transcribí" : "";
    paso(`Recibí ${RECIBI[m.formato] ?? "el mensaje"} de ${quien}${transcribi}, ${contar(propias)}.`);
    observaciones.push(...propias);
  }

  const ultimo = mensajes.at(-1);
  const fuente = {
    id: "wsp-chat-ejemplo",
    tipo: "whatsapp",
    formato: null,
    titulo: `WhatsApp · ${ultimo?.chat ?? "chat de la obra"}`,
    recibido_at: ultimo?.recibido_at ?? ctx.now().toISOString(),
    archivo: null,
    resumen: `${mensajes.length} mensajes, ${observaciones.length} con avance de alguna partida`,
    simulado: true,
  };
  paso(`Listo: ${observaciones.length} observaciones del chat.`);
  return { fuente, mensajes, observaciones, pasos };
}
