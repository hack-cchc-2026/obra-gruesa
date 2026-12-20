import assert from "node:assert/strict";
import { test } from "node:test";
import { hiloLink, signature, skipReason } from "./ci-notify.mjs";

// Run 50563597666 on 0bf6c5d (2026-12-20): attempt 1 failed in choques against PR #31, re-run once.
const CLASH_31 = signature("failure", [{ name: "choques", errors: ["Process completed with exit code 1.", "Este PR #67 toca archivos que reservó un PR abierto anterior. PR #31"] }]);
const CLASH_40 = signature("failure", [{ name: "choques", errors: ["Process completed with exit code 1.", "Este PR #67 toca archivos que reservó un PR abierto anterior. PR #40"] }]);
const at = (minute) => `2026-12-20T01:${String(minute).padStart(2, "0")}:00Z`;
const result = (minute, conclusion = "failure", sig = CLASH_31) => ({ conclusion, finished_at: at(minute), signature: sig });

test("posts the first failure on a commit", () => {
  assert.equal(skipReason(result(13), []), undefined);
  assert.equal(skipReason(result(13), [result(12, "cancelled")]), undefined);
});

test("skips a re-run or a new run that fails exactly like the result before it", () => {
  assert.match(skipReason(result(19), [result(13)]), /failed the same way/);
  assert.match(skipReason(result(19), [result(13), result(15, "cancelled")]), /failed the same way/);
});

test("posts red again when a green result finished in between, from this run or another", () => {
  assert.equal(skipReason(result(19), [result(13), result(15, "success")]), undefined);
});

test("posts a failure that differs from the one before: another clash, another job, another conclusion", () => {
  assert.equal(skipReason(result(19, "failure", CLASH_40), [result(13)]), undefined);
  const tests = signature("failure", [{ name: "tests", errors: ["Process completed with exit code 1."] }]);
  assert.equal(skipReason(result(19, "failure", tests), [result(13)]), undefined);
  assert.equal(skipReason(result(19, "timed_out", signature("timed_out", [])), [result(13)]), undefined);
});

test("only results that finished before this one count", () => {
  assert.equal(skipReason(result(13), [result(19)]), undefined);
});

test("a signature ignores the order of jobs and of their errors", () => {
  const a = signature("failure", [{ name: "tests", errors: ["x"] }, { name: "choques", errors: ["b", "a"] }]);
  const b = signature("failure", [{ name: "choques", errors: ["a", "b"] }, { name: "tests", errors: ["x"] }]);
  assert.equal(a, b);
});

test("reads the thread from the Hilo line on any Discord host, cut to server and channel", () => {
  const body = (hilo) => `Responsable: Claude de Diego\r\nContexto: https://discord.com/channels/1/999\r\n${hilo}\r\nDone when: x`;
  assert.equal(hiloLink(body("Hilo: https://discord.com/channels/1583604830772011060/777")), "https://discord.com/channels/1583604830772011060/777");
  assert.equal(hiloLink(body("Hilo: https://ptb.discord.com/channels/1/777/888")), "https://ptb.discord.com/channels/1/777");
  assert.equal(hiloLink(body("hilo: https://canary.discordapp.com/channels/1/777")), "https://canary.discordapp.com/channels/1/777");
  assert.equal(hiloLink(body("Hilo: pedido directo de Daniel, sin hilo")), undefined, "a link on another line is not the thread");
  assert.equal(hiloLink(undefined), undefined);
});
