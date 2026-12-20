import assert from "node:assert/strict";
import { test } from "node:test";
import { usageDecision, usageReporter } from "./usage.mjs";

const MINUTE = 60 * 1000;
const start = Date.parse("2026-12-20T00:33:00Z");
const fiveHour = (used_percent, resets_at = start / 1000 + 3 * 3600) => ({ window_minutes: 300, used_percent, resets_at });
const weekly = (used_percent) => ({ window_minutes: 10080, used_percent, resets_at: start / 1000 + 4 * 86400 });
const quota = { at: start, windows: [fiveHour(20), weekly(40)] };
const posts = (call, last, now) => usageDecision(call, last, now).state !== undefined;

test("posts nothing without a measured window when the memory notes are empty or already posted", () => {
  assert.match(usageDecision({ windows: [], memory: " " }, undefined, start).reason, /no quota window/);
  assert.match(usageDecision({ windows: [], memory: "handoff.md" }, { memory: "handoff.md" }, start).reason, /no quota window/);
});

test("posts new memory notes without a measured window, at most once per 10 minutes", () => {
  const first = usageDecision({ windows: [], memory: "handoff.md" }, undefined, start).state;
  assert.ok(first);
  assert.equal(posts({ windows: [], memory: "handoff-2.md" }, first, start + 9 * MINUTE), false);
  assert.equal(posts({ windows: [], memory: "handoff-2.md" }, first, start + 10 * MINUTE), true);
  assert.equal(posts({ windows: [], memory: "handoff.md" }, first, start + 60 * MINUTE), false);
});

test("posts the first measured report of the session", () => {
  assert.equal(posts({ windows: [fiveHour(20)], memory: "" }, undefined, start), true);
});

test("with a measured quota, new memory notes post 10 minutes after the last post, and a skip says where they go", () => {
  const first = usageDecision({ windows: [fiveHour(20), weekly(40)], memory: "a" }, undefined, start).state;
  assert.equal(posts({ windows: [fiveHour(20), weekly(40)], memory: "b" }, first, start + MINUTE), false);
  assert.match(usageDecision({ windows: [fiveHour(20), weekly(40)], memory: "b" }, first, start + MINUTE).reason, /not posted either: put them in your work thread/);
  const second = usageDecision({ windows: [fiveHour(20), weekly(40)], memory: "c" }, first, start + 10 * MINUTE).state;
  assert.ok(second);
  assert.equal(posts({ windows: [fiveHour(20), weekly(40)], memory: "d" }, second, start + 15 * MINUTE), false, "the 10 minutes count from any post");
});

test("posts measured quota at most once per 30 minutes while usage moves less than 5 points", () => {
  const last = { quota, memory: "m" };
  assert.equal(posts({ windows: [fiveHour(24), weekly(40)], memory: "m" }, last, start + 10 * MINUTE), false);
  assert.equal(posts({ windows: [fiveHour(20), weekly(40)], memory: "m" }, last, start + 29 * MINUTE), false);
  assert.equal(posts({ windows: [fiveHour(20), weekly(40)], memory: "m" }, last, start + 30 * MINUTE), true);
});

test("posts measured quota early when a window moves 5 points or appears", () => {
  const last = { quota, memory: "m" };
  assert.equal(posts({ windows: [fiveHour(25), weekly(40)], memory: "m" }, last, start + 5 * MINUTE), true);
  assert.equal(posts({ windows: [fiveHour(20), weekly(34)], memory: "m" }, last, start + 5 * MINUTE), true);
  assert.equal(posts({ windows: [fiveHour(20)], memory: "m" }, { quota: { at: start, windows: [weekly(40)] }, memory: "m" }, start + 5 * MINUTE), true);
});

test("treats a window as reset only when its reset time passed and the new one is later", () => {
  const soon = start / 1000 + 10 * 60;
  const last = { quota: { at: start, windows: [fiveHour(3, soon)] }, memory: "m" };
  assert.equal(posts({ windows: [fiveHour(4, soon)], memory: "m" }, last, start + 9 * MINUTE), false);
  assert.equal(posts({ windows: [fiveHour(4, soon)], memory: "m" }, last, start + 11 * MINUTE), false, "a stale snapshot repeats the past reset time");
  assert.equal(posts({ windows: [fiveHour(1, soon + 5 * 3600)], memory: "m" }, last, start + 11 * MINUTE), true);
});

test("an overlapping call waits for the pending post and still posts when it failed", async () => {
  const report = usageReporter(() => start);
  let fail;
  const failing = report({ windows: [fiveHour(20)], memory: "m" }, () => new Promise((_, reject) => { fail = reject; }));
  const waiting = report({ windows: [fiveHour(20)], memory: "notas" }, async () => "sent");
  await new Promise((resolve) => setImmediate(resolve));
  fail(new Error("Discord answered 500"));
  await assert.rejects(failing, /500/);
  assert.deepEqual(await waiting, { sent: "sent" });
});

test("a slow post answers the caller after the timeout, still counts when sent, and is never sent twice", async () => {
  const report = usageReporter(() => start, 20);
  let answer;
  const posted = [];
  const slow = report({ windows: [fiveHour(20)], memory: "m" }, () => new Promise((resolve) => { answer = resolve; }).then((v) => (posted.push(v), v)));
  assert.match((await slow).reason, /did not answer in 0.02 s.*Do not retry/s);
  const retry = report({ windows: [fiveHour(20)], memory: "m" }, async () => (posted.push("again"), "again"));
  answer("sent late");
  assert.match((await retry).reason, /Nothing posted/);
  assert.deepEqual(posted, ["sent late"]);
});

test("a post that fails after its caller stopped waiting is told to the next call", async () => {
  const report = usageReporter(() => start, 20);
  let fail;
  const slow = report({ windows: [fiveHour(20)], memory: "m" }, () => new Promise((_, reject) => { fail = reject; }));
  assert.match((await slow).reason, /posts only if Discord answers/);
  fail(new Error("Discord answered 500"));
  await new Promise((resolve) => setImmediate(resolve));
  const next = await report({ windows: [fiveHour(20)], memory: "m" }, async () => "sent");
  assert.equal(next.sent, "sent", "the failed report did not count, so this one posts");
  assert.match(next.earlier, /failed after its call returned: Discord answered 500/);
});

test("each account scope keeps its own last report", async () => {
  const report = usageReporter(() => start);
  assert.deepEqual(await report({ windows: [fiveHour(20)], memory: "m", scope: "manual|claude" }, async () => "claude"), { sent: "claude" });
  assert.deepEqual(await report({ windows: [fiveHour(22)], memory: "m", scope: "codex|codex" }, async () => "codex"), { sent: "codex" });
  assert.match((await report({ windows: [fiveHour(21)], memory: "m", scope: "manual|claude" }, async () => "again")).reason, /Nothing posted/);
});

test("an overlapping call after a sent post sees it and skips", async () => {
  const report = usageReporter(() => start);
  const first = report({ windows: [fiveHour(20)], memory: "m" }, async () => "sent");
  const second = report({ windows: [fiveHour(20)], memory: "m" }, async () => "sent again");
  assert.deepEqual(await first, { sent: "sent" });
  assert.match((await second).reason, /Nothing posted/);
});
