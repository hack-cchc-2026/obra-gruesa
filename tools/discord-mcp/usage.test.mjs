import assert from "node:assert/strict";
import { test } from "node:test";
import { usageSkipReason } from "./usage.mjs";

const MINUTE = 60 * 1000;
const start = Date.parse("2026-12-20T00:33:00Z");
const fiveHour = (used_percent, resets_at = start / 1000 + 3 * 3600) => ({ window_minutes: 300, used_percent, resets_at });
const weekly = (used_percent) => ({ window_minutes: 10080, used_percent, resets_at: start / 1000 + 4 * 86400 });
const last = { at: start, windows: [fiveHour(20), weekly(40)] };

test("posts nothing when no quota window was measured", () => {
  assert.match(usageSkipReason([], undefined, start), /no quota window/);
  assert.match(usageSkipReason([], last, start + 60 * MINUTE), /no quota window/);
});

test("posts the first measured report of the session", () => {
  assert.equal(usageSkipReason([fiveHour(20)], undefined, start), undefined);
});

test("posts at most once per 30 minutes while usage moves less than 5 points", () => {
  assert.match(usageSkipReason([fiveHour(24), weekly(40)], last, start + 10 * MINUTE), /Nothing posted/);
  assert.match(usageSkipReason([fiveHour(20), weekly(40)], last, start + 29 * MINUTE), /Nothing posted/);
  assert.equal(usageSkipReason([fiveHour(20), weekly(40)], last, start + 30 * MINUTE), undefined);
});

test("posts early when a window moves 5 points, appears or resets", () => {
  assert.equal(usageSkipReason([fiveHour(25), weekly(40)], last, start + 5 * MINUTE), undefined);
  assert.equal(usageSkipReason([fiveHour(20), weekly(34)], last, start + 5 * MINUTE), undefined);
  assert.equal(usageSkipReason([fiveHour(20)], { at: start, windows: [weekly(40)] }, start + 5 * MINUTE), undefined);
  const resetSoon = { at: start, windows: [fiveHour(3, start / 1000 + 10 * 60)] };
  assert.match(usageSkipReason([fiveHour(4, start / 1000 + 10 * 60)], resetSoon, start + 9 * MINUTE), /Nothing posted/);
  assert.equal(usageSkipReason([fiveHour(1, start / 1000 + 5 * 3600)], resetSoon, start + 11 * MINUTE), undefined);
});
