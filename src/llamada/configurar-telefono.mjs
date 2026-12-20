// Run once with the variables in src/.env: node llamada/configurar-telefono.mjs
// Creates or updates the webhook secret, the webhook tools, the phone agent and the SIP number in
// ElevenLabs, and saves their ids in src/.data/elevenlabs.json. Prints only ids and what is missing.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "../server/main.mjs";
import { ElevenLabsError, IDS_FILE } from "./agente.mjs";
import { configurePhone } from "./telefono.mjs";

loadEnv(join(dirname(fileURLToPath(import.meta.url)), "..", ".env"));

try {
  const ids = await configurePhone();
  console.log(`Agente telefónico listo: ${ids.phone_agent_id}`);
  console.log(`Número importado (${ids.provider}): ${ids.phone_number_id}`);
  console.log(`Secreto del webhook: ${ids.secret_id}`);
  console.log(`Herramientas webhook: ${Object.entries(ids.webhook_tool_ids).map(([k, v]) => `${k}=${v}`).join(", ")}`);
  console.log(`Guardado en ${IDS_FILE}`);
  const missing = [
    ...(Object.entries(process.env).some(([k, v]) => k.startsWith("LLAMADA_NUMBER_") && /^\+[1-9]\d{7,14}$/.test(v)) ? [] : ["LLAMADA_NUMBER_<actor> con el celular, por ejemplo LLAMADA_NUMBER_A02=+569..."]),
    ...(process.env.LLAMADA_TRANSPORTE === "telefono" ? [] : ["LLAMADA_TRANSPORTE=telefono, para que las incidencias llamen al celular"]),
  ];
  for (const m of missing) console.log(`Falta en src/.env: ${m}`);
} catch (err) {
  if (!(err instanceof ElevenLabsError)) throw err;
  console.error(err.message);
  process.exitCode = 1;
}
