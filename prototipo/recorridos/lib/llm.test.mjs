import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { apiUserMessage } from "./llm.mjs";

test("the Messages API payload sends PDFs as documents and preserves image media types", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "recorridos-llm-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const attachments = [
    ["guia.PDF", "document", "application/pdf", Buffer.from("%PDF-1.7")],
    ["foto.png", "image", "image/png", Buffer.from([137, 80, 78, 71])],
    ["foto.jpeg", "image", "image/jpeg", Buffer.from([255, 216, 255])],
  ];
  const files = await Promise.all(attachments.map(async ([name, , , bytes]) => {
    const file = path.join(dir, name);
    await fs.writeFile(file, bytes);
    return file;
  }));

  assert.deepEqual(apiUserMessage("Lee los adjuntos.", files), {
    role: "user",
    content: [
      ...attachments.map(([, type, media_type, bytes]) => ({
        type, source: { type: "base64", media_type, data: bytes.toString("base64") },
      })),
      { type: "text", text: "Lee los adjuntos." },
    ],
  });
});
