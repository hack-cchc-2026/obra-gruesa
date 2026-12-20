import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createStore } from "./store.mjs";

function tempFile(t) {
  const dir = mkdtempSync(join(tmpdir(), "og-store-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, "state.json");
}

test("save leaves a parseable scene file and no temp files behind", (t) => {
  const file = tempFile(t);
  const store = createStore({ file });
  store.setMeta({ now: "2026-12-21T21:15:00Z" });
  store.insert("messages", { id: "M1", text: "hola" });
  const saved = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(saved.meta.now, "2026-12-21T21:15:00Z");
  assert.equal(saved.messages[0].text, "hola");
  assert.deepEqual(readdirSync(join(file, "..")).filter((n) => n.includes(".tmp-")), []);
});

test("invalid JSON is backed up before warning and starting empty", (t) => {
  const file = tempFile(t);
  writeFileSync(file, "{truncado");
  const warn = t.mock.method(console, "warn", () => {
    assert.equal(readFileSync(`${file}.corrupt`, "utf8"), "{truncado");
  });
  const store = createStore({ file });
  assert.equal(warn.mock.callCount(), 1);
  assert.equal(store.meta().now, null);
  store.setMeta({ now: "2026-12-21T21:15:00Z" });
  assert.equal(JSON.parse(readFileSync(file, "utf8")).meta.now, "2026-12-21T21:15:00Z");
});

test("a failed backup aborts startup without announcing recovery or losing the scene", (t) => {
  const file = tempFile(t);
  writeFileSync(file, "{truncado");
  mkdirSync(`${file}.corrupt`);
  const warn = t.mock.method(console, "warn", () => {});
  assert.throws(() => createStore({ file }), { syscall: "rename", path: file, dest: `${file}.corrupt` });
  assert.equal(warn.mock.callCount(), 0);
  assert.equal(readFileSync(file, "utf8"), "{truncado");
});

test("a read error leaves the original path untouched", (t) => {
  const file = tempFile(t);
  mkdirSync(file);
  const warn = t.mock.method(console, "warn", () => {});
  assert.throws(() => createStore({ file }), { code: "EISDIR" });
  assert.equal(warn.mock.callCount(), 0);
  assert.deepEqual(readdirSync(file), []);
});

test("an invalid parent path is not a missing scene", (t) => {
  const parent = tempFile(t);
  writeFileSync(parent, "file");
  assert.throws(() => createStore({ file: join(parent, "state.json") }), { code: "ENOTDIR" });
});
