import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { approvers, teamIds, verdict } from "./aprobaciones.mjs";
import { gravedad, isCard, ocurrencias, score } from "./puntaje.mjs";

const card = (fm, occ) => `---\ndate: 2026-12-19\n${fm}---\n\n# T\n\n## Lección\n\n- not an occurrence\n\n## Ocurrencias\n\n${occ.map((o) => `- ${o}\n`).join("")}`;

test("gravedad reads the number or the word, and defaults to media", () => {
  assert.equal(gravedad(card("gravedad: 10\n", [])), 10);
  assert.equal(gravedad(card("gravedad: alta\n", [])), 4);
  assert.equal(gravedad(card("", [])), 2);
  assert.equal(gravedad(card("gravedad: 7\n", [])), 2);
});

test("ocurrencias counts only the lines of its section, and 1 without the section", () => {
  assert.equal(ocurrencias(card("", ["a", "b", "c"])), 3);
  assert.equal(ocurrencias("---\n---\n# T\n\n## Error\n\n- x\n"), 1);
});

test("nuevo counts only occurrences added since the last plan", () => {
  const before = { "docs/lessons/2026-12-19-a.md": card("gravedad: 4\n", ["x"]) };
  const now = {
    "docs/lessons/2026-12-19-a.md": card("gravedad: 4\n", ["x", "y"]),
    "docs/lessons/2026-12-20-b.md": card("gravedad: critica\n", ["z"]),
  };
  const r = score(now, before);
  assert.equal(r.total, 4 * 2 + 10);
  assert.equal(r.nuevo, 4 + 10);
  assert.equal(score(now).nuevo, r.total);
});

test("README.md and registro.md are not cards", () => {
  assert.deepEqual(["docs/lessons/README.md", "docs/lessons/registro.md", "docs/lessons/2026-12-19-x.md"].filter(isCard), ["docs/lessons/2026-12-19-x.md"]);
});

test("only a teammate's ✅ approves: bots and strangers do not", () => {
  const team = new Set(["1", "2"]);
  const users = [{ id: "1" }, { id: "2", bot: true }, { id: "3" }];
  assert.deepEqual(approvers(users, team), ["1"]);
});

test("the team list joins OG_EQUIPO_DISCORD_IDS and equipo.json, and is empty without both", () => {
  const home = mkdtempSync(join(tmpdir(), "equipo-"));
  assert.equal(teamIds({ GRANOLA_HOME: home }).size, 0);
  writeFileSync(join(home, "equipo.json"), JSON.stringify({ discord_ids: ["9"] }));
  assert.deepEqual([...teamIds({ GRANOLA_HOME: home, OG_EQUIPO_DISCORD_IDS: "7, 8" })].sort(), ["7", "8", "9"]);
});

test("an edited decision is never approved, even with a teammate's ✅", () => {
  const team = new Set(["1"]);
  const users = [{ id: "1" }];
  assert.deepEqual(verdict({ id: "m", edited_timestamp: null }, users, team), { message_id: "m", aprobada: true, editada: false, por: ["1"] });
  assert.deepEqual(verdict({ id: "m", edited_timestamp: "2026-12-19T14:00:00+00:00" }, users, team), { message_id: "m", aprobada: false, editada: true, por: ["1"] });
});
