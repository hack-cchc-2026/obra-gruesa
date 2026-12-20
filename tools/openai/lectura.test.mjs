import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

const schema = {
  type: "object", additionalProperties: false, required: ["avance"],
  properties: { avance: { type: "number" } },
};
const input = { system: "Lee la obra", prompt: "¿Qué avance hay?", schema, cacheKey: "ejemplo" };

async function reader(t, path) {
  const dir = await mkdtemp(join(tmpdir(), "lectura-openai-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const file of [path, "src/lectura/openai.mjs"]) {
    await mkdir(dirname(join(dir, file)), { recursive: true });
    await copyFile(new URL("../../" + file, import.meta.url), join(dir, file));
  }
  process.env.LLM_MODE = "openai";
  process.env.OPENAI_API_KEY = "solo-prueba";
  delete process.env.OPENAI_MODEL;
  delete process.env.OPENAI_VIDEO_MODEL;
  return import(join(dir, path));
}

for (const file of ["src/lectura/llm.mjs", "prototipo/recorridos/lib/llm.mjs"]) {
  test(`${file} sends structured multimodal input and replays without a key`, async (t) => {
    const { ask, calls, CACHE_DIR } = await reader(t, file);
    await mkdir(dirname(CACHE_DIR), { recursive: true });
    const images = [join(dirname(CACHE_DIR), "foto.png"), join(dirname(CACHE_DIR), "guia.PDF")];
    await Promise.all(images.map(path => writeFile(path, "abc")));
    const transport = t.mock.method(globalThis, "fetch", async () => Response.json({
      status: "completed", model: "modelo-test",
      output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text: '{"avance":35}' }] }],
    }));
    assert.deepEqual(await ask({ ...input, images }), { avance: 35 });
    const [url, options] = transport.mock.calls[0].arguments;
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(options.headers.Authorization, "Bearer solo-prueba");
    const body = JSON.parse(options.body);
    assert.equal(body.store, false);
    assert.equal(body.model, "gpt-6.1-sol");
    assert.equal(body.reasoning, undefined);
    assert.equal(body.instructions, input.system);
    assert.deepEqual(body.text.format, { type: "json_schema", name: "lectura", strict: true, schema });
    assert.deepEqual(body.input[0].content, [
      { type: "input_image", image_url: "data:image/png;base64,YWJj" },
      { type: "input_file", filename: "documento.pdf", file_data: "data:application/pdf;base64,YWJj" },
      { type: "input_text", text: input.prompt },
    ]);
    assert.doesNotMatch(await readFile(join(CACHE_DIR, "ejemplo.json"), "utf8"), /solo-prueba/);
    delete process.env.OPENAI_API_KEY;
    assert.deepEqual(await ask(input), { avance: 35 });
    assert.equal(transport.mock.callCount(), 1);
    assert.equal(calls[0].model, "modelo-test");
    assert.equal(calls[1].path, "cache");
  });
}

test("video batches use Astra with medium effort independently of the general model", async (t) => {
  const { ask } = await reader(t, "prototipo/recorridos/lib/llm.mjs");
  process.env.OPENAI_MODEL = "otro-modelo";
  const transport = t.mock.method(globalThis, "fetch", async () => Response.json({
    status: "completed",
    output: [{ type: "message", content: [{ type: "output_text", text: '{"avance":35}' }] }],
  }));
  await ask({ ...input, agent: "video" });
  process.env.OPENAI_VIDEO_MODEL = "otro-video";
  await ask({ ...input, cacheKey: "otro-lote", agent: "video" });
  const bodies = transport.mock.calls.map(call => JSON.parse(call.arguments[1].body));
  assert.deepEqual(bodies.map(body => body.model), ["gpt-6.3-astra", "otro-video"]);
  for (const body of bodies) assert.equal(body.reasoning.effort, "medium");
});

test("cache mode, missing credentials and provider failures never fall back or cache an error", async (t) => {
  const { ask, LlmUnavailable, calls } = await reader(t, "src/lectura/llm.mjs");
  const replies = [
    new Response("solo-prueba", { status: 401 }),
    Response.json({ status: "incomplete", output: [] }),
    Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "refusal" }] }] }),
    Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: "solo-prueba" }] }] }),
  ];
  const transport = t.mock.method(globalThis, "fetch", async () => {
    if (replies.length) return replies.shift();
    throw new Error("solo-prueba");
  });
  process.env.LLM_MODE = "cache";
  await assert.rejects(ask(input), /LLM_MODE=cache/);
  process.env.LLM_MODE = "openai";
  delete process.env.OPENAI_API_KEY;
  await assert.rejects(ask(input), /OPENAI_API_KEY/);
  assert.equal(transport.mock.callCount(), 0);
  process.env.OPENAI_API_KEY = "solo-prueba";
  process.env.OPENAI_MODEL = "modelo-alternativo";
  for (let i = 0; i < 5; i++) {
    await assert.rejects(ask(input), e => e instanceof LlmUnavailable && !e.message.includes("solo-prueba"));
  }
  assert.equal(JSON.parse(transport.mock.calls[0].arguments[1].body).model, "modelo-alternativo");
  assert.equal(transport.mock.callCount(), 5);
  assert.deepEqual(calls, []);
});
