import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { agentEntry, agentRouter, agentSignature, appendAgentInbox, deliver, gitBranch, mentionedAgents, ownPullRequests, TEAM_WEBHOOK_ID } from "./agent-inbox.mjs";

const HOOK = fileURLToPath(new URL("./agent-inbox.mjs", import.meta.url));
const snowflake = (ms) => String(BigInt(ms - 1420070400000) << 22n);
const message = (content, { id = snowflake(Date.now()), username = "Claude de Diego · review (opus-5.5@Diegofpdt)", webhook_id = TEAM_WEBHOOK_ID } = {}) =>
  ({ id, content, webhook_id, author: { username, bot: true } });
const prs = [
  { number: 15, headRefName: "agente/daniel/sin-gh", headRefOid: "ABCDEF1234567890abcdef1234567890abcdef12",
    body: "Responsable: Claude de Daniel\r\nContexto: https://discord.com/channels/1583604830772011060/999\r\nHilo: https://discord.com/channels/1583604830772011060/777\r\n" },
  { number: 16, headRefName: "agente/diego/mapa", headRefOid: "1111111111111111111111111111111111111111",
    body: "Responsable: Claude de Diego · mapa\nHilo: https://discord.com/channels/1/888" },
  { number: 18, headRefName: "agente/daniel/link-a-mensaje", headRefOid: "3333333333333333333333333333333333333333",
    body: "Responsable: Claude de Daniel\nHilo: https://discord.com/channels/1583604830772011060/1583620200819986534/1583834543297921174" },
  { number: 17, headRefName: "agente/daniel-sr/x", headRefOid: "2222222222222222222222222222222222222222",
    body: "Responsable: Claude de Danielito\n" },
];
const own = ownPullRequests(prs, "Daniel");
const HEAD = "abcdef1234567890abcdef1234567890abcdef12";
const OLD = "9".repeat(40);

test("finds this laptop's agents by name and local name, not a longer persona", () => {
  assert.deepEqual(mentionedAgents("Claude de Daniel · granola: revisa. Codex de Daniel también. Claude de Danielito no.", "Daniel"),
    ["claude de daniel · granola", "codex de daniel"]);
  assert.deepEqual(mentionedAgents("Claude de Min Soo, toma esto", "Min Soo"), ["claude de min soo"]);
});

test("keeps only open PRs whose Responsable is an agent of this laptop, with branch, head SHA and thread link", () => {
  assert.deepEqual(own, [
    { number: 15, branch: "agente/daniel/sin-gh", sha: "abcdef1234567890abcdef1234567890abcdef12", thread: "777" },
    { number: 18, branch: "agente/daniel/link-a-mensaje", sha: "3333333333333333333333333333333333333333", thread: undefined },
  ]);
});

test("a Responsable line with more text or more agents stays this laptop's PR", () => {
  const { entries, router } = recorder();
  const pr = (number, owner) => ({ number, headRefName: `rama-${number}`, headRefOid: "4".repeat(40), body: `Responsable: ${owner}` });
  router.update({ persona: "Daniel", prs: [pr(30, "Claude de Daniel y Claude de Diego L"), pr(31, "Claude de Daniel - orquestador")] });
  router.handle(message(`#30 Ship at ${OLD}`), "500");
  router.handle(message(`#31 Fix first at ${OLD}`), "500");
  assert.deepEqual(entries.map((entry) => entry.branches), [["rama-30"], ["rama-31"]]);
});

test("a persona matches whole: Diego is not Diego F", () => {
  const others = ["Diego F", "Daniel"];
  assert.deepEqual(mentionedAgents("Claude de Diego F: revisa. Claude de Diego, tú también.", "Diego", others), ["claude de diego"]);
  assert.deepEqual(mentionedAgents("Claude de Diego F: revisa.", "Diego", others), []);
  assert.deepEqual(mentionedAgents("Claude de Diego Fix first at x", "Diego", others), ["claude de diego"]);
  const pr = (owner) => ({ number: 1, headRefName: "b", headRefOid: HEAD, body: `Responsable: ${owner}` });
  assert.equal(ownPullRequests([pr("Claude de Diego F")], "Diego", others).length, 0);
  assert.equal(ownPullRequests([pr("Claude de Diego · mapa")], "Diego", others).length, 1);
});

test("a signature with spaces in the model is an agent signature", () => {
  assert.equal(agentSignature(message("x", { username: "Claude de Daniel (Opus 5.5@Hellonston)" })), "Claude de Daniel");
});

test("an agent message that names this laptop becomes an entry", () => {
  const entry = agentEntry(message("Claude de Daniel: el mapa ya está en main."), "500", { persona: "Daniel", own });
  assert.equal(entry.author, "Claude de Diego · review");
  assert.deepEqual(entry.to, ["claude de daniel"]);
  assert.deepEqual(entry.branches, []);
});

test("a verdict in the playbook format reaches the PR's branch by its thread, PR number or head SHA", () => {
  const verdict = (text, channel = "500", username) => agentEntry(message(text, { username }), channel, { persona: "Daniel", own })?.branches;
  assert.deepEqual(verdict(`Fix first at \`${OLD}\`: falta el test.`, "777"), ["agente/daniel/sin-gh"], "an older SHA in the PR's thread");
  assert.equal(verdict(`#20 Ship at ${OLD}`, "1583620200819986534"), undefined, "a Hilo message link does not make #agent-chat the thread");
  assert.deepEqual(verdict(`Ship PR #15 at ${OLD}`), ["agente/daniel/sin-gh"]);
  assert.deepEqual(verdict(`Hold en https://github.com/o/r/pull/15 at ${OLD}`), ["agente/daniel/sin-gh"]);
  assert.deepEqual(verdict(`**Ship** at \`${HEAD.toUpperCase()}\``), ["agente/daniel/sin-gh"]);
  assert.equal(verdict(`Ship PR #150 at ${OLD}`), undefined);
  assert.equal(verdict(`Ship PR #16 at ${OLD}`), undefined);
  assert.equal(verdict("Fix first: falta el test.", "777"), undefined, "no full SHA");
  assert.equal(verdict(`ship it, PR #15 at ${OLD}`), undefined, "not the playbook word");
  assert.equal(verdict(`Ship at ${HEAD.slice(0, 12)}`), undefined, "a short SHA");
  assert.equal(verdict(`Fix first at ${OLD}`, "777", "Claude de Daniel · review (opus-5.5@Hellonston)"), undefined,
    "an agent of this laptop");
});

test("ignores humans' webhooks, other webhooks and unsigned webhook posts", () => {
  const options = { persona: "Daniel", own };
  assert.equal(agentEntry(message("Claude de Daniel", { webhook_id: "42" }), "500", options), undefined);
  assert.equal(agentEntry(message("Claude de Daniel", { username: "GitHub CI" }), "500", options), undefined);
  assert.equal(agentEntry(message("Claude de Daniel", { webhook_id: null }), "500", options), undefined);
  assert.equal(agentEntry(message("Claude de Daniel"), "500", { persona: undefined, own }), undefined);
});

test("reads the branch of a checkout and of a git worktree without git", () => {
  const root = mkdtempSync(join(tmpdir(), "agent-inbox-git-"));
  mkdirSync(join(root, "repo/.git/worktrees/w"), { recursive: true });
  writeFileSync(join(root, "repo/.git/HEAD"), "ref: refs/heads/main\n");
  writeFileSync(join(root, "repo/.git/worktrees/w/HEAD"), "ref: refs/heads/agente/daniel/sin-gh\n");
  mkdirSync(join(root, "w/sub"), { recursive: true });
  writeFileSync(join(root, "w/.git"), `gitdir: ${join(root, "repo/.git/worktrees/w")}\n`);
  assert.equal(gitBranch(join(root, "repo")), "main");
  assert.equal(gitBranch(join(root, "w/sub")), "agente/daniel/sin-gh");
});

function sandbox() {
  const root = mkdtempSync(join(tmpdir(), "agent-inbox-hook-"));
  mkdirSync(join(root, "w/.git"), { recursive: true });
  writeFileSync(join(root, "w/.git/HEAD"), "ref: refs/heads/agente/daniel/sin-gh\n");
  mkdirSync(join(root, "other/.git"), { recursive: true });
  writeFileSync(join(root, "other/.git/HEAD"), "ref: refs/heads/agente/daniel/otra\n");
  return { root, file: join(root, "inbox.jsonl") };
}
const entry = (id, to, branches = []) => ({ id, channel: "777", author: "Claude de Diego · review", content: `mensaje ${id}`, to, branches });

test("a session gets its branch's verdicts and its name, once each", () => {
  const { root, file } = sandbox();
  const now = Date.now();
  appendAgentInbox(entry(snowflake(now - 2 * 60 * 60 * 1000), ["claude de daniel"]), file);
  appendAgentInbox(entry(snowflake(now - 1000), [], ["agente/daniel/sin-gh"]), file);
  appendAgentInbox(entry(snowflake(now - 900), ["claude de daniel · mapa"]), file);
  appendAgentInbox(entry(snowflake(now - 800), ["claude de daniel"]), file);
  const input = { session_id: "s1", cwd: join(root, "w") };
  const first = deliver(input, file);
  assert.doesNotMatch(first, new RegExp(snowflake(now - 2 * 60 * 60 * 1000)), "older than the first-call window");
  assert.match(first, new RegExp(snowflake(now - 1000)));
  assert.doesNotMatch(first, new RegExp(snowflake(now - 900)), "another session's local name");
  assert.match(first, new RegExp(snowflake(now - 800)));
  assert.equal(deliver(input, file), undefined, "nothing repeats");
  appendAgentInbox(entry(snowflake(now), ["claude de daniel"]), file);
  assert.equal(deliver(input, file).split("\n").length, 2, "only the new message");
  assert.equal(deliver({ session_id: "s2", cwd: join(root, "other") }, file).split("\n").length, 3,
    "another session on another branch gets only the messages to its name");
});

test("the hook reads only the local inbox and answers PostToolUse JSON with the session's local name", () => {
  const { root } = sandbox();
  const now = Date.now();
  const env = { ...process.env, TMPDIR: root, CLAUDE_PROJECT_DIR: "" };
  const inbox = spawnSync(process.execPath, ["-e", "console.log(require('node:os').tmpdir())"], { env, encoding: "utf8" }).stdout.trim();
  const file = join(inbox, `team-discord-${process.getuid()}-agents`, "inbox.jsonl");
  appendAgentInbox(entry(snowflake(now - 500), ["claude de daniel · mapa"]), file);
  appendAgentInbox(entry(snowflake(now - 400), ["claude de daniel"]), file);
  writeFileSync(join(inbox, "discord-agent-names.json"), JSON.stringify({ [process.pid]: "Claude de Daniel · mapa" }));
  const run = () => spawnSync(process.execPath, [HOOK], { env, encoding: "utf8",
    input: JSON.stringify({ session_id: "s3", cwd: join(root, "other"), hook_event_name: "PostToolUse" }) });
  const result = run();
  assert.equal(result.stderr, "");
  const { hookSpecificOutput } = JSON.parse(result.stdout);
  assert.equal(hookSpecificOutput.hookEventName, "PostToolUse");
  assert.match(hookSpecificOutput.additionalContext, new RegExp(snowflake(now - 500)));
  assert.doesNotMatch(hookSpecificOutput.additionalContext, new RegExp(snowflake(now - 400)));
  assert.equal(run().stdout, "");
});

test("the hook stays silent when the watcher has written nothing", () => {
  const { root } = sandbox();
  const result = spawnSync(process.execPath, [HOOK], { env: { ...process.env, TMPDIR: root }, encoding: "utf8",
    input: JSON.stringify({ session_id: "s4", cwd: root }) });
  assert.equal(result.status, 0);
  assert.equal(result.stdout + result.stderr, "");
});

function recorder() {
  const entries = [];
  const lines = [];
  const warnings = [];
  const router = agentRouter({ append: (entry) => entries.push(entry), print: (line) => lines.push(line),
    warn: (line) => warnings.push(line) });
  return { entries, lines, warnings, router };
}

test("a verdict read before its PR is listed reaches the inbox at the next PR list, once", () => {
  const { entries, lines, router } = recorder();
  router.update({ persona: "Daniel", prs: [] });
  router.handle(message(`#15 Fix first at ${OLD}: falta el caso negativo.`), "777");
  router.handle(message("PR #15 sigue en CI"), "777");
  assert.equal(entries.length, 0);
  router.update({ prs });
  router.update({ prs });
  assert.deepEqual(entries.map((entry) => entry.branches), [["agente/daniel/sin-gh"]]);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^AGENT 777 \d+$/);
});

test("a verdict that names this laptop before its PR is listed later reaches the branch, without a second name delivery", () => {
  const { entries, lines, router } = recorder();
  router.update({ persona: "Daniel", prs: [] });
  router.handle(message(`Claude de Daniel: #15 Fix first at ${OLD}`), "777");
  router.update({ prs });
  assert.deepEqual(entries.map(({ to, branches }) => ({ to, branches })),
    [{ to: ["claude de daniel"], branches: [] }, { to: [], branches: ["agente/daniel/sin-gh"] }]);
  assert.equal(lines.length, 1);
});

test("messages wait for the persona when gh has not answered yet", () => {
  const { entries, router } = recorder();
  router.handle(message("Claude de Daniel: listo el mapa"), "500");
  assert.equal(entries.length, 0);
  router.update({ persona: "Daniel", prs });
  assert.deepEqual(entries.map((entry) => entry.to), [["claude de daniel"]]);
});

test("only the team webhook teaches personas: another webhook cannot hide a mention", () => {
  const { entries, router } = recorder();
  router.update({ persona: "Diego", prs: [] });
  router.handle(message("hola", { username: "Claude de Diego X (m@x)", webhook_id: "42" }), "500");
  router.handle(message("Claude de Diego X: revisa"), "500");
  assert.deepEqual(entries.map((entry) => entry.to), [["claude de diego"]]);
});

test("the AGENT line is printed even when the inbox write fails", () => {
  const lines = [];
  const router = agentRouter({ append: () => { throw new Error("EACCES"); }, print: (line) => lines.push(line), warn: () => {} });
  router.update({ persona: "Daniel", prs });
  router.handle(message("Claude de Daniel: listo"), "500");
  router.update({ prs });
  assert.equal(lines.length, 1);
});

test("a failing inbox never throws out of the router and the message is retried", () => {
  let broken = true;
  const entries = [];
  const warnings = [];
  const router = agentRouter({ append: (entry) => { if (broken) throw new Error("EACCES"); entries.push(entry); },
    print: () => {}, warn: (line) => warnings.push(line) });
  router.update({ persona: "Daniel", prs });
  assert.doesNotThrow(() => router.handle(message("Claude de Daniel: listo"), "500"));
  assert.match(warnings[0], /EACCES/);
  broken = false;
  router.update({ prs });
  assert.equal(entries.length, 1);
});

test("a subagent gets only its branch's verdicts, from its first call on", () => {
  const { root, file } = sandbox();
  const now = Date.now();
  appendAgentInbox(entry(snowflake(now - 1000), [], ["agente/daniel/sin-gh"]), file);
  const input = { session_id: "s7", agent_id: "agent-1", cwd: join(root, "w") };
  assert.equal(deliver(input, file), undefined, "the main agent already got the last hour");
  appendAgentInbox(entry(snowflake(now - 500), ["claude de daniel"]), file);
  appendAgentInbox(entry(snowflake(now - 400), [], ["agente/daniel/sin-gh"]), file);
  const text = deliver(input, file);
  assert.doesNotMatch(text, new RegExp(snowflake(now - 500)), "the session's plain name is for the main agent");
  assert.match(text, new RegExp(snowflake(now - 400)));
});

test("a corrupt inbox line is skipped once and the rest still arrives", () => {
  const { root, file } = sandbox();
  const now = Date.now();
  appendAgentInbox(entry(snowflake(now - 500), ["claude de daniel"]), file);
  writeFileSync(file, '{"id": "roto\n{"id":"1","to":null}\n', { flag: "a" });
  appendAgentInbox(entry(snowflake(now - 400), ["claude de daniel"]), file);
  const input = { session_id: "s8", cwd: root };
  const text = deliver(input, file);
  assert.match(text, new RegExp(snowflake(now - 500)));
  assert.match(text, new RegExp(snowflake(now - 400)));
  assert.equal(deliver(input, file), undefined);
});

test("past the context limit, the rest arrives at the next tool call without repeats", () => {
  const { root, file } = sandbox();
  const now = Date.now();
  for (let i = 0; i < 20; i++) appendAgentInbox({ ...entry(snowflake(now - 20 + i), ["claude de daniel"]), content: "x".repeat(600) }, file);
  const input = { session_id: "s5", cwd: root };
  const ids = [];
  for (let text; (text = deliver(input, file));) {
    assert.ok(text.length <= 8000);
    ids.push(...text.match(/mensaje \d+/g));
  }
  assert.equal(ids.length, 20);
  assert.equal(new Set(ids).size, 20);
});

test("refuses an inbox directory that other accounts can write", () => {
  const { root } = sandbox();
  const shared = join(root, "shared");
  mkdirSync(shared);
  chmodSync(shared, 0o777);
  const file = join(shared, "inbox.jsonl");
  assert.throws(() => appendAgentInbox(entry(snowflake(Date.now()), ["claude de daniel"]), file), /mode 0700/);
  writeFileSync(file, JSON.stringify(entry(snowflake(Date.now()), ["claude de daniel"])) + "\n");
  assert.throws(() => deliver({ session_id: "s6", cwd: root }, file), /mode 0700/);
});
