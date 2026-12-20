import assert from "node:assert/strict";
import { test } from "node:test";
import { skipReason } from "./ci-notify.mjs";

// Shapes from the GitHub API for run 50563597666, re-run once on 0bf6c5d (2026-12-20).
const run = (attempt, conclusion = "failure") => ({ id: 50563597666, attempt, created_at: "2026-12-20T01:12:40Z", conclusion });
const listed = [
  { id: 50563597666, created_at: "2026-12-20T01:12:40Z", conclusion: "failure" },
  { id: 50563590516, created_at: "2026-12-20T01:12:36Z", conclusion: "cancelled" },
];

test("posts the first failed attempt of a run on a new commit", () => {
  assert.equal(skipReason(run(1), { earlierAttempts: [], sameCommitRuns: listed }), undefined);
});

test("skips a re-run when an earlier attempt of the same run already failed", () => {
  assert.match(skipReason(run(2), { earlierAttempts: ["failure"], sameCommitRuns: listed }), /earlier attempt/);
  assert.match(skipReason(run(3, "timed_out"), { earlierAttempts: ["success", "startup_failure"], sameCommitRuns: listed }), /earlier attempt/);
});

test("posts a re-run whose earlier attempts did not fail", () => {
  assert.equal(skipReason(run(2), { earlierAttempts: ["cancelled"], sameCommitRuns: listed }), undefined);
});

test("skips a new run that repeats the result of the previous run on the same commit", () => {
  const later = { id: 50563700000, attempt: 1, created_at: "2026-12-20T01:14:00Z", conclusion: "failure" };
  assert.match(skipReason(later, { earlierAttempts: [], sameCommitRuns: listed }), /same result/);
  assert.equal(skipReason({ ...later, conclusion: "timed_out" }, { earlierAttempts: [], sameCommitRuns: listed }), undefined);
});
