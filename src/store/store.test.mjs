import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createStore } from "./store.mjs";

const tempFile = () => join(mkdtempSync(join(tmpdir(), "og-store-")), "state.json");

test("save leaves a parseable scene file and no temp files behind", () => {
  const file = tempFile();
  const store = createStore({ file });
  store.setMeta({ now: "2026-12-21T21:15:00Z" });
  store.insert("messages", { id: "M1", text: "hola" });
  const saved = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(saved.meta.now, "2026-12-21T21:15:00Z");
  assert.equal(saved.messages[0].text, "hola");
  assert.deepEqual(readdirSync(join(file, "..")).filter((n) => n.includes(".tmp-")), []);
});

test("an unreadable saved scene is set aside instead of crashing startup", () => {
  const file = tempFile();
  writeFileSync(file, "{truncado");
  const store = createStore({ file });
  assert.equal(store.meta().now, null);
  assert.ok(existsSync(`${file}.corrupt`));
  store.setMeta({ now: "2026-12-21T21:15:00Z" });
  assert.equal(JSON.parse(readFileSync(file, "utf8")).meta.now, "2026-12-21T21:15:00Z");
});
