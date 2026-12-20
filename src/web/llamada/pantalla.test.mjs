import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { screenKeeper } from "./pantalla.mjs";

function fakes({ fails = false } = {}) {
  const doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const locks = [];
  const nav = {
    wakeLock: {
      request: async () => {
        if (fails) throw new Error("NotAllowedError");
        locks.push(new EventTarget());
        return locks.at(-1);
      },
    },
  };
  const seen = [];
  return { doc, nav, locks, seen, keeper: screenKeeper(nav, doc, (on) => seen.push(on)) };
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test("when the browser releases the lock the phone says so, and asks again on return", async () => {
  const { doc, locks, seen, keeper } = fakes();
  await keeper.request();
  assert.deepEqual(seen, [true]);

  doc.visibilityState = "hidden";
  locks[0].dispatchEvent(new Event("release"));
  assert.deepEqual(seen, [true, false]);

  doc.visibilityState = "visible";
  doc.dispatchEvent(new Event("visibilitychange"));
  await tick();
  assert.equal(locks.length, 2);
  assert.deepEqual(seen, [true, false, true]);
});

test("a refused lock leaves the screen-on hint", async () => {
  const { seen, keeper } = fakes({ fails: true });
  await keeper.request();
  assert.deepEqual(seen, [false]);
});

// WCAG 2.x contrast ratio; AA asks 4.5:1 for small text.
function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("the standby text stays readable on the dark screen (WCAG AA)", () => {
  const css = readFileSync(new URL("./llamada.css", import.meta.url), "utf8");
  const dark = css.match(/--dark:\s*(#[0-9a-f]{6})/i)[1];
  const text = css.match(/\.screen\.standby\s*{[^}]*?[^-]color:\s*(#[0-9a-f]{6})/i)[1];
  assert.ok(contrast(text, dark) >= 4.5, `contrast ${contrast(text, dark).toFixed(2)}:1`);
});
