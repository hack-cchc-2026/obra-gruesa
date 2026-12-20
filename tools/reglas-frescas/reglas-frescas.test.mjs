import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { fetchEnv, staleRules, warning } from "./reglas-frescas.mjs";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "reglas-frescas.mjs");
const ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "test",
  GIT_COMMITTER_EMAIL: "test@example.com",
};
const git = (cwd, ...args) => execFileSync("git", args, { cwd, env: ENV, stdio: "pipe", encoding: "utf8" }).trim();

function commit(dir, files, message) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  git(dir, "add", "--", ...Object.keys(files));
  git(dir, "commit", "-q", "-m", message);
}

// A bare "origin" with one commit on main, a clone that pushes to it, and the session's checkout.
function setup() {
  const root = mkdtempSync(join(tmpdir(), "reglas-frescas-"));
  const origin = join(root, "origin.git");
  git(root, "init", "-q", "--bare", "-b", "main", origin);
  const upstream = join(root, "upstream");
  git(root, "clone", "-q", origin, upstream);
  git(upstream, "checkout", "-q", "-b", "main");
  commit(upstream, { "AGENTS.md": "v1\n", "docs/rules/git.md": "v1\n", "src/app.mjs": "v1\n" }, "inicio");
  git(upstream, "push", "-q", "origin", "main");
  const work = join(root, "work");
  git(root, "clone", "-q", origin, work);
  const pushMain = (files, message) => {
    commit(upstream, files, message);
    git(upstream, "push", "-q", "origin", "main");
  };
  return { root, origin, work, pushMain };
}

test("a checkout behind on a rule file gets the files, how far behind and the fix", async () => {
  const { work, pushMain } = setup();
  pushMain({ "src/app.mjs": "v2\n" }, "código");
  pushMain({ "docs/rules/git.md": "v2\n" }, "regla nueva");
  const stale = await staleRules(work);
  assert.deepEqual(stale, { files: ["docs/rules/git.md"], behind: 2, ruleCommits: 1, fetched: true });
  const text = warning(stale);
  assert.match(text, /2 commits detrás de origin\/main/);
  assert.match(text, /docs\/rules\/git\.md/);
  assert.match(text, /git merge origin\/main/);
  assert.match(text, /git show origin\/main:<ruta>/);
});

test("the hook updates origin/main and preserves the reviewer's FETCH_HEAD", async () => {
  const { work, pushMain } = setup();
  git(work, "fetch", "-q", "origin", "main");
  const fetchHead = join(work, ".git", "FETCH_HEAD");
  const before = readFileSync(fetchHead, "utf8");
  pushMain({ "AGENTS.md": "v2\n" }, "regla nueva");
  assert.equal((await staleRules(work))?.fetched, true);
  assert.equal(readFileSync(fetchHead, "utf8"), before);
});

test("a session that starts in a subdirectory still sees the rule files of the whole repo", async () => {
  const { work, pushMain } = setup();
  pushMain({ "src/app.mjs": "v2\n", "docs/rules/git.md": "v2\n" }, "regla nueva");
  const stale = await staleRules(join(work, "src"));
  assert.deepEqual(stale, { files: ["docs/rules/git.md"], behind: 1, ruleCommits: 1, fetched: true });
});

test("skills and the PR template count as rules", async () => {
  const { work, pushMain } = setup();
  pushMain({ ".claude/skills/enjambre/SKILL.md": "v2\n", ".github/pull_request_template.md": "v2\n" }, "skill y plantilla");
  assert.deepEqual((await staleRules(work))?.files, [".claude/skills/enjambre/SKILL.md", ".github/pull_request_template.md"]);
});

test("a checkout equal to origin/main is silent", async () => {
  const { work } = setup();
  assert.equal(await staleRules(work), null);
});

test("commits on main that touch no rule file are silent", async () => {
  const { work, pushMain } = setup();
  pushMain({ "src/app.mjs": "v2\n" }, "código");
  assert.equal(await staleRules(work), null);
});

test("a branch that edits a rule file itself is ahead, not stale", async () => {
  const { work } = setup();
  git(work, "checkout", "-q", "-b", "agente/x/regla");
  commit(work, { "AGENTS.md": "v2 de la rama\n" }, "cambio la regla");
  assert.equal(await staleRules(work), null);
});

test("a branch that already has main's rule change does not warn again", async () => {
  const { work, pushMain } = setup();
  pushMain({ "AGENTS.md": "v2\n" }, "regla nueva");
  git(work, "fetch", "-q", "origin", "main");
  git(work, "checkout", "-q", "-b", "agente/x/tarea");
  git(work, "merge", "-q", "origin/main");
  commit(work, { "src/app.mjs": "rama\n" }, "trabajo");
  assert.equal(await staleRules(work), null);
});

test("offline, it compares with the origin/main it already has", async () => {
  const { root, work, pushMain } = setup();
  pushMain({ "AGENTS.md": "v2\n" }, "regla nueva");
  git(work, "fetch", "-q", "origin", "main");
  git(work, "remote", "set-url", "origin", join(root, "no-existe.git"));
  assert.deepEqual(await staleRules(work), { files: ["AGENTS.md"], behind: 1, ruleCommits: 1, fetched: false });
  assert.match(warning(await staleRules(work)), /último fetch/);
});

test("a rule file that main renames is named on both sides", async () => {
  const { work, pushMain } = setup();
  const upstream = join(dirname(work), "upstream");
  git(upstream, "mv", "docs/rules/git.md", "docs/rules/git-nuevo.md");
  git(upstream, "commit", "-q", "-m", "renombra la regla");
  git(upstream, "push", "-q", "origin", "main");
  assert.deepEqual((await staleRules(work))?.files.sort(), ["docs/rules/git-nuevo.md", "docs/rules/git.md"]);
});

test("a shallow clone of a task branch with no merge base still warns", async () => {
  const { root, origin, pushMain } = setup();
  const upstream = join(root, "upstream");
  git(upstream, "checkout", "-q", "-b", "agente/x/tarea");
  commit(upstream, { "src/app.mjs": "rama\n" }, "trabajo");
  git(upstream, "push", "-q", "origin", "agente/x/tarea");
  git(upstream, "checkout", "-q", "main");
  pushMain({ "src/app.mjs": "v2\n" }, "código");
  const work = join(root, "shallow");
  git(root, "clone", "-q", "--depth", "1", "--no-single-branch", "--branch", "agente/x/tarea", `file://${origin}`, work);
  pushMain({ "AGENTS.md": "v2\n" }, "regla nueva");
  const stale = await staleRules(work);
  assert.deepEqual(stale?.files, ["AGENTS.md"]);
  assert.equal(stale.noBase, true);
  assert.match(warning(stale), /AGENTS\.md/);
  assert.match(warning(stale), /git fetch --unshallow origin/);
  assert.doesNotMatch(warning(stale), /git merge origin\/main/);
});

test("a shallow clone with no origin/main is not fetched, so its history stays whole", async () => {
  const { root, origin, pushMain } = setup();
  pushMain({ "src/app.mjs": "v2\n" }, "código");
  const work = join(root, "single");
  git(root, "clone", "-q", "--depth", "2", "--branch", "main", `file://${origin}`, work);
  git(work, "remote", "set-branches", "origin", "otra");
  git(work, "update-ref", "-d", "refs/remotes/origin/main");
  git(work, "checkout", "-q", "-b", "agente/x/t");
  commit(work, { "src/app.mjs": "rama\n" }, "trabajo");
  pushMain({ "AGENTS.md": "v2\n" }, "regla nueva");
  assert.equal(await staleRules(work), null);
  assert.equal(git(work, "rev-list", "--count", "HEAD"), "3");
});

test("a fetch past the timeout is killed with its ssh: no process outlives the hook", async () => {
  const { root, work } = setup();
  const pidFile = join(root, "ssh.pid");
  const fakeSsh = join(root, "ssh-lento.sh");
  writeFileSync(fakeSsh, `#!/bin/sh\necho $$ > ${pidFile}\nexec sleep 30\n`);
  chmodSync(fakeSsh, 0o755);
  git(work, "remote", "set-url", "origin", "ssh://git@example.invalid/x.git");
  const before = process.env.GIT_SSH_COMMAND;
  process.env.GIT_SSH_COMMAND = fakeSsh;
  try {
    const started = Date.now();
    await staleRules(work, { fetchTimeout: 1500 });
    assert.ok(Date.now() - started < 5000);
  } finally {
    if (before === undefined) delete process.env.GIT_SSH_COMMAND;
    else process.env.GIT_SSH_COMMAND = before;
  }
  const pid = Number(readFileSync(pidFile, "utf8"));
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.throws(() => process.kill(pid, 0), /ESRCH/, "the ssh child is gone");
});

test("the hook kills ssh even when it ignores SIGTERM and git exits first", async () => {
  const { root, work } = setup();
  const fakeSsh = join(root, "ssh-simulado.sh");
  const pidFile = join(root, "ssh.pid");
  writeFileSync(fakeSsh, `#!/bin/sh
trap '' TERM
echo $$ > "${pidFile}"
exec sleep 30
`, { mode: 0o755 });
  git(work, "remote", "set-url", "origin", "ssh://git@example.invalid/x.git");
  execFileSync(process.execPath, [SCRIPT], {
    cwd: work,
    env: { ...ENV, CLAUDE_PROJECT_DIR: work, GIT_SSH_COMMAND: fakeSsh, GIT_SSH_VARIANT: "ssh" },
    timeout: 10000,
  });
  const pid = Number(readFileSync(pidFile, "utf8"));
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.throws(() => process.kill(pid, 0), /ESRCH/, "ssh survived the hook");
});

test("a shallow clone that already has origin/main keeps its merge base", async () => {
  const { root, origin, pushMain } = setup();
  pushMain({ "src/app.mjs": "v2\n" }, "código");
  pushMain({ "src/app.mjs": "v3\n" }, "más código");
  const work = join(root, "depth3");
  git(root, "clone", "-q", "--depth", "3", `file://${origin}`, work);
  git(work, "checkout", "-q", "-b", "agente/x/t");
  commit(work, { "src/app.mjs": "rama\n" }, "trabajo");
  pushMain({ "src/app.mjs": "v4\n" }, "código nuevo");
  assert.equal(await staleRules(work), null);
  assert.notEqual(git(work, "merge-base", "HEAD", "origin/main"), "");
});

test("the fetch never prompts: no terminal prompt and ssh in batch mode, keeping the user's ssh command", () => {
  assert.equal(fetchEnv({}).GIT_TERMINAL_PROMPT, "0");
  assert.equal(fetchEnv({}).GIT_SSH_COMMAND, "ssh -o BatchMode=yes");
  assert.equal(fetchEnv({ GIT_SSH_COMMAND: "ssh -i ~/.ssh/k" }).GIT_SSH_COMMAND, "ssh -i ~/.ssh/k -o BatchMode=yes");
  assert.equal(fetchEnv({}, "ssh -F cfg").GIT_SSH_COMMAND, "ssh -F cfg -o BatchMode=yes");
  const wrapper = fetchEnv({ GIT_SSH: "/usr/local/bin/ssh-con-llave" });
  assert.equal(wrapper.GIT_SSH_COMMAND, undefined, "GIT_SSH_COMMAND would replace the GIT_SSH wrapper");
  assert.equal(wrapper.GIT_TERMINAL_PROMPT, "0");
});

test("a rule file with an accent is named as is", async () => {
  const { work, pushMain } = setup();
  pushMain({ "docs/rules/diseño.md": "v1\n" }, "regla nueva");
  assert.deepEqual((await staleRules(work))?.files, ["docs/rules/diseño.md"]);
});

test("importing the module with an argv[1] that is not a file does not throw", () => {
  const url = new URL("./reglas-frescas.mjs", import.meta.url).href;
  const out = execFileSync(process.execPath, ["-e", `import(${JSON.stringify(url)}).then((m) => console.log(m.FETCH_TIMEOUT_MS))`, "x"], { encoding: "utf8" });
  assert.equal(out.trim(), "5000");
});

test("a repo with no remote is silent", async () => {
  const dir = mkdtempSync(join(tmpdir(), "reglas-frescas-"));
  git(dir, "init", "-q", "-b", "main");
  commit(dir, { "AGENTS.md": "v1\n" }, "inicio");
  assert.equal(await staleRules(dir), null);
});

test("the hook prints SessionStart context when stale, and exits 0 silently outside a repo", () => {
  const { work, pushMain } = setup();
  pushMain({ "AGENTS.md": "v2\n" }, "regla nueva");
  const run = (cwd) => execFileSync("node", [SCRIPT], { cwd, env: { ...ENV, CLAUDE_PROJECT_DIR: "" }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const out = JSON.parse(run(work));
  assert.equal(out.hookSpecificOutput.hookEventName, "SessionStart");
  assert.match(out.hookSpecificOutput.additionalContext, /AGENTS\.md/);
  assert.equal(run(mkdtempSync(join(tmpdir(), "reglas-frescas-"))), "");
});
