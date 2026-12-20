import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("./plan-scene.js", import.meta.url), "utf8");
const wallsFor = runInNewContext(source.slice(source.indexOf("const EYE"), source.indexOf("export function")) + "\nwallsFor");

test("a staircase has an opening at its foot but not onto the lower floor at its top", () => {
  const stairs = { x: 7, y: 4.5, w: 2.4, h: 5.5, stairs: true };
  const before = { x: 7, y: 0, w: 7, h: 4.5 };
  const after = { x: 7, y: 10, w: 7, h: 2 };
  const walls = wallsFor([stairs, before, after]);
  const wallAt = (z) => walls.some((w) => w.y === z && w.x <= 8.2 && w.x + w.w >= 8.2);
  assert.equal(wallAt(4.5), false);
  assert.equal(wallAt(10), true);
});
