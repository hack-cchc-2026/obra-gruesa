// Shared by the tower and recorridos. Keep the key and attachments on the server.
import { readFileSync } from "node:fs";
import { extname } from "node:path";

const imageTypes = { ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif" };

function attachment(file) {
  const ext = extname(file).toLowerCase();
  const bytes = readFileSync(file).toString("base64");
  if (ext === ".pdf") {
    return { type: "input_file", filename: "documento.pdf", file_data: "data:application/pdf;base64," + bytes };
  }
  const mime = imageTypes[ext] || "image/jpeg";
  return { type: "input_image", image_url: `data:${mime};base64,${bytes}` };
}

export async function askOpenAI({ system, prompt, images, schema, agent }, LlmUnavailable) {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new LlmUnavailable("Falta OPENAI_API_KEY para LLM_MODE=openai");
  const video = agent === "video";
  const model = video
    ? process.env.OPENAI_VIDEO_MODEL?.trim() || "gpt-6.3-astra"
    : process.env.OPENAI_MODEL?.trim() || "gpt-6.1-sol";
  const content = [...images.map(attachment), { type: "input_text", text: prompt }];
  let response;
  try {
    response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(120_000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model, store: false, instructions: system,
        ...(video && { reasoning: { effort: "medium" } }),
        input: [{ role: "user", content }],
        text: { format: { type: "json_schema", name: "lectura", strict: true, schema } },
      }),
    });
  } catch {
    throw new LlmUnavailable("No se pudo conectar con OpenAI");
  }
  // Provider errors can include parts of the key or the user's input.
  if (!response.ok) throw new LlmUnavailable(`OpenAI respondió HTTP ${response.status}`);
  try {
    const data = await response.json();
    const message = data.output?.find((item) => item.type === "message");
    const text = message?.content?.find((part) => part.type === "output_text")?.text;
    if (data.status === "completed" && text) {
      const answer = JSON.parse(text);
      if (answer && typeof answer === "object" && !Array.isArray(answer)) {
        return { path: "api", model: data.model || model, cost_usd: null, answer };
      }
    }
  } catch {
    throw new LlmUnavailable("OpenAI devolvió una respuesta que no se pudo leer");
  }
  throw new LlmUnavailable("OpenAI no devolvió una lectura JSON completa");
}
