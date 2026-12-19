// Manual testing of the readers. They do not store anything; the collector does.
import { basename } from "node:path";
import { LlmUnavailable } from "../../lectura/llm.mjs";
import { readPhoto } from "../../lectura/fotos.mjs";
import { pendingQuestionsFor, programFor, readText } from "../../lectura/texto.mjs";

async function answer(ctx, read) {
  try {
    ctx.send(200, await read());
  } catch (err) {
    if (err instanceof LlmUnavailable) return ctx.send(503, { error: err.message });
    throw err;
  }
}

function readPhotoRoute(req, res, ctx) {
  const { file, author_id, at, text } = ctx.body || {};
  if (!file) return ctx.send(400, { error: "Falta file: el nombre de una foto de prototipo/datos/fotos/" });
  const state = ctx.store.snapshot();
  const name = basename(file);
  const msg = state.messages.find((m) => m.photo === name);
  const authorId = author_id || msg?.from_id;
  return answer(ctx, () => readPhoto({
    file: name, fronts: state.fronts, items: programFor(state),
    author: state.actors.find((a) => a.id === authorId) || null,
    at: at || msg?.at || null,
    text: text ?? (author_id ? "" : msg?.text || ""),
  }));
}

function readTextRoute(req, res, ctx) {
  const { text, author_id, at } = ctx.body || {};
  if (!text) return ctx.send(400, { error: "Falta text: el mensaje a leer" });
  const state = ctx.store.snapshot();
  const msg = state.messages.find((m) => m.from_id === author_id && (m.text === text || m.audio?.transcript === text));
  return answer(ctx, () => readText({
    text, fronts: state.fronts, items: programFor(state), at: at || msg?.at || state.meta.now,
    author: state.actors.find((a) => a.id === author_id) || null,
    pending_questions: pendingQuestionsFor(state, author_id),
  }));
}

export const routes = [
  { method: "POST", path: "/api/lectura/foto", handler: readPhotoRoute },
  { method: "POST", path: "/api/lectura/texto", handler: readTextRoute },
];
