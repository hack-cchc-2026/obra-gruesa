// Run once with the key in src/.env: node llamada/crear-agente.mjs
// Creates or updates the ElevenLabs agent from llamada/agente.json and saves its ids in
// src/.data/elevenlabs.json, where the server reads them. Prints only the ids.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "../server/main.mjs";
import { ElevenLabsError, IDS_FILE, upsertAgent } from "./agente.mjs";

loadEnv(join(dirname(fileURLToPath(import.meta.url)), "..", ".env"));

try {
  const { agent_id, tool_ids } = await upsertAgent();
  console.log(`Agente listo: ${agent_id}`);
  console.log(`Herramientas: ${Object.entries(tool_ids).map(([k, v]) => `${k}=${v}`).join(", ")}`);
  console.log(`Guardado en ${IDS_FILE}`);
} catch (err) {
  if (!(err instanceof ElevenLabsError)) throw err;
  console.error(err.message);
  process.exitCode = 1;
}
