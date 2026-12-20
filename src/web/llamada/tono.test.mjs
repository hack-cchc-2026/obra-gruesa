import { test } from "node:test";
import assert from "node:assert/strict";
import { ringtone, connectClick, RING_PERIOD } from "./tono.mjs";

const RATE = 48000;
const peak = (s) => s.reduce((m, x) => Math.max(m, Math.abs(x)), 0);

test("the ringtone is loud and never clips", () => {
  const ring = ringtone(RATE);
  assert.ok(ring.every(Number.isFinite));
  assert.ok(peak(ring) > 0.8 && peak(ring) < 0.9, `peak ${peak(ring)}`);
});

test("the ringtone starts at once and each loop ends in a pause, like a phone", () => {
  const ring = ringtone(RATE);
  assert.equal(ring.length, Math.round(RING_PERIOD * RATE));
  assert.ok(peak(ring.subarray(0, 0.05 * RATE)) > 0.3, "silent start delays the ring");
  assert.ok(peak(ring.subarray(ring.length - 0.5 * RATE)) < 0.01, "no pause between rings");
});

test("the connect click is short and quieter than the ring", () => {
  const click = connectClick(RATE);
  assert.ok(click.length / RATE <= 0.15);
  assert.ok(peak(click) > 0.3 && peak(click) <= 0.6 + 1e-6);
});
