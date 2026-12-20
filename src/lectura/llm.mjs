// Cache first. On a miss, cache mode stops, openai uses Responses, and the default keeps the local demo fallback.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const CACHE_DIR = join(HERE, "cache");

export const API_MODEL = "claude-sonnet-5-5";
const CLI_MODEL = "sonnet";
const TIMEOUT_MS = 120_000;
// Claude Sonnet 5.5 list prices, USD per million tokens (Anthropic pricing, 2026-11).
const PRICE = { input: 2, output: 10, cache_read: 0.1, cache_write: 2.5 };

export class LlmUnavailable extends Error {
  constructor(message) {
    super(message);
    this.name = "LlmUnavailable";
  }
}

/** Calls made in this process, for the eval: { cacheKey, path, ms, cost_usd }. */
export const calls = [];

export function hashKey(...parts) {
  return createHash("sha256").update(parts.map((p) => JSON.stringify(p)).join("\n")).digest("hex").slice(0, 12);
}

export async function ask({ system, prompt, images = [], schema, cacheKey }) {
  if (!cacheKey) throw new Error("ask() needs a cacheKey");
  const file = join(CACHE_DIR, `${cacheKey}.json`);
  if (existsSync(file)) {
    const hit = JSON.parse(readFileSync(file, "utf8"));
    calls.push({ cacheKey, path: "cache", ms: 0, cost_usd: 0, original: hit.meta });
    return hit.answer;
  }
  if (process.env.LLM_MODE === "cache") {
    throw new LlmUnavailable(`Sin respuesta guardada para ${cacheKey} y LLM_MODE=cache`);
  }

  const started = Date.now();
  let result;
  if (process.env.LLM_MODE === "openai") {
    const { askOpenAI } = await import("./openai.mjs");
    result = await askOpenAI({ system, prompt, images, schema }, LlmUnavailable);
  } else if (process.env.ANTHROPIC_API_KEY) result = await askApi({ system, prompt, images, schema });
  else if (await cliAvailable()) result = await askCli({ system, prompt, images, schema });
  else throw new LlmUnavailable("No hay modelo: falta ANTHROPIC_API_KEY y el CLI `claude` no está instalado");

  const meta = {
    path: result.path, model: result.model, ms: Date.now() - started, cost_usd: result.cost_usd,
    created_at: new Date().toISOString(),
  };
  calls.push({ cacheKey, ...meta });
  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(file, JSON.stringify({ key: cacheKey, meta, answer: result.answer }, null, 2) + "\n");
  return result.answer;
}

async function askApi({ system, prompt, images, schema }) {
  let Anthropic;
  try {
    ({ default: Anthropic } = await import("@anthropic-ai/sdk"));
  } catch (err) {
    if (err.code !== "ERR_MODULE_NOT_FOUND" || !err.message.includes("'@anthropic-ai/sdk'")) throw err;
    if (await cliAvailable()) return askCli({ system, prompt, images, schema });
    throw new LlmUnavailable(`ANTHROPIC_API_KEY está definida pero falta el paquete @anthropic-ai/sdk (${err.code || err.message})`);
  }
  const client = new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 2 });
  const content = [
    ...images.map((path) => ({
      type: "image",
      source: { type: "base64", media_type: mediaType(path), data: readFileSync(path).toString("base64") },
    })),
    { type: "text", text: prompt },
  ];
  const response = await client.beta.messages.create({
    model: API_MODEL,
    max_tokens: 4000,
    system,
    messages: [{ role: "user", content }],
    output_config: { effort: "medium", format: { type: "json_schema", schema } },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
  if (response.stop_reason === "refusal") {
    throw new LlmUnavailable(`El modelo se negó a responder (${response.stop_details?.category || "sin categoría"})`);
  }
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  const u = response.usage;
  const cost = ((u.input_tokens || 0) * PRICE.input + (u.output_tokens || 0) * PRICE.output
    + (u.cache_read_input_tokens || 0) * PRICE.cache_read
    + (u.cache_creation_input_tokens || 0) * PRICE.cache_write) / 1e6;
  return { path: "api", model: response.model, cost_usd: cost, answer: JSON.parse(text) };
}

let cliChecked = null;
function cliAvailable() {
  cliChecked ??= run("claude", ["--version"], { input: "", timeout: 15_000 }).then((r) => r.code === 0, () => false);
  return cliChecked;
}

async function askCli({ system, prompt, images, schema }) {
  const dirs = [...new Set(images.map((p) => dirname(p)))];
  if (dirs.length > 1) throw new Error("askCli: all images must live in one folder");
  const cwd = dirs[0] || HERE;
  const text = images.length
    ? `${prompt}\n\nAntes de responder, lee con la herramienta Read estas imágenes:\n${images.map((p) => `- ${p}`).join("\n")}`
    : prompt;
  const args = [
    "-p", "--output-format", "json", "--model", CLI_MODEL,
    "--system-prompt", system,
    "--json-schema", JSON.stringify(schema),
    "--tools", images.length ? "Read" : "",
    ...(images.length ? ["--allowedTools", "Read(./**)"] : []),
    "--safe-mode", "--strict-mcp-config", "--no-session-persistence", "--setting-sources", "",
  ];
  const res = await run("claude", args, { input: text, cwd, timeout: TIMEOUT_MS });
  if (res.code !== 0 && !res.stdout.trim()) {
    throw new LlmUnavailable(`El CLI claude falló (código ${res.code}): ${res.stderr.slice(0, 300)}`);
  }
  let out;
  try {
    out = JSON.parse(res.stdout);
  } catch {
    throw new LlmUnavailable(`El CLI claude devolvió algo que no es JSON: ${res.stdout.slice(0, 300)}`);
  }
  if (out.is_error) throw new LlmUnavailable(`El CLI claude devolvió un error: ${String(out.result).slice(0, 300)}`);
  const answer = out.structured_output ?? parseJsonText(out.result);
  const model = Object.keys(out.modelUsage || {}).find((m) => m.includes("sonnet")) || CLI_MODEL;
  return { path: "cli", model, cost_usd: out.total_cost_usd ?? null, answer };
}

function parseJsonText(text) {
  const m = String(text).match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (!m) throw new LlmUnavailable(`La respuesta del modelo no trae JSON: ${String(text).slice(0, 200)}`);
  return JSON.parse(m[0]);
}

function mediaType(path) {
  const ext = extname(path).toLowerCase();
  return { ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif" }[ext] || "image/jpeg";
}

function run(cmd, args, { input, cwd, timeout }) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, env: process.env, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new LlmUnavailable(`El CLI claude no respondió en ${timeout / 1000} s`));
    }, timeout);
    child.stdout.on("data", (d) => { stdout += d; });
    child.stderr.on("data", (d) => { stderr += d; });
    child.on("error", (err) => { clearTimeout(timer); reject(err); });
    child.on("close", (code) => { clearTimeout(timer); resolve({ code, stdout, stderr }); });
    child.stdin.end(input);
  });
}
