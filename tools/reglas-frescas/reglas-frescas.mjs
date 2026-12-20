#!/usr/bin/env node
// Warns a session that starts on a checkout behind origin/main on the rule files. Runs as the
// SessionStart hook of Claude Code (.claude/settings.json) and Codex (.codex/hooks.json); what it
// prints goes into the session's context.
//
//   node tools/reglas-frescas/reglas-frescas.mjs
//
// It fetches origin/main with a short timeout; offline or slow, it compares with the origin/main the
// repo already has. It prints nothing when the checkout already has every rule change of origin/main,
// and it always exits 0: a hook must never stop a session from starting.
import { execFileSync, spawn } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const RULE_PATHS = ["AGENTS.md", "CLAUDE.md", "CODING_STANDARDS.md", "REVIEW.md", "GLOSSARY.md", "docs/agents/", "docs/rules/", ".agents/skills/", ".claude/skills/", ".github/pull_request_template.md"];
export const FETCH_TIMEOUT_MS = 5000;
const MAX_FILES = 8;

// core.quotePath=false: a path with an accent prints as is, so `git show origin/main:<ruta>` works.
const git = (cwd, args, { timeout = 10_000, env = process.env, detached = false } = {}) =>
  execFileSync("git", ["-c", "core.quotePath=false", ...args], { cwd, encoding: "utf8", timeout, env, detached, stdio: ["ignore", "pipe", "ignore"] }).trim();
const lines = (text) => text.split("\n").filter(Boolean);

// GIT_TERMINAL_PROMPT covers HTTPS only; ssh asks for a passphrase or a host key on the terminal
// unless it runs in batch mode.
// A GIT_SSH wrapper is left alone: GIT_SSH_COMMAND would replace it.
export function fetchEnv(env, configuredSsh) {
  if (env.GIT_SSH && !env.GIT_SSH_COMMAND && !configuredSsh) return { ...env, GIT_TERMINAL_PROMPT: "0" };
  const ssh = env.GIT_SSH_COMMAND || configuredSsh || "ssh";
  return { ...env, GIT_TERMINAL_PROMPT: "0", GIT_SSH_COMMAND: `${ssh} -o BatchMode=yes` };
}

function configuredSsh(cwd) {
  try {
    return git(cwd, ["config", "core.sshCommand"]);
  } catch {
    return undefined;
  }
}

// Offline, a slow network, a missing origin or a refused credential make the fetch fail; that is
// expected. The refspec names origin/main so that a single-branch clone gets it too. Detached, the
// fetch has no terminal to prompt on and leads its own process group, so the timeout kills its ssh
// too. A shallow clone with no origin/main is not fetched: a shallow fetch would cut its history.
function fetchMain(cwd, timeout) {
  let env;
  try {
    if (git(cwd, ["rev-parse", "--is-shallow-repository"]) === "true" && !hasOriginMain(cwd)) return Promise.resolve(false);
    env = fetchEnv(process.env, configuredSsh(cwd));
  } catch {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    const args = ["fetch", "--quiet", "--no-tags", "--no-write-fetch-head", "origin", "+refs/heads/main:refs/remotes/origin/main"];
    const child = spawn("git", args, { cwd, env, detached: true, stdio: "ignore" });
    // SIGTERM first lets git remove its .lock files; SIGKILL a moment later ends whatever is left.
    const killGroup = (signal) => {
      try {
        process.kill(-child.pid, signal);
      } catch {
        // The group already exited.
      }
    };
    const timer = setTimeout(() => {
      killGroup("SIGTERM");
      setTimeout(() => killGroup("SIGKILL"), 500);
      resolve(false);
    }, timeout);
    child.on("error", () => {
      clearTimeout(timer);
      resolve(false);
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      resolve(code === 0);
    });
  });
}

function hasMergeBase(cwd) {
  try {
    git(cwd, ["merge-base", "HEAD", "origin/main"]);
    return true;
  } catch {
    return false;
  }
}

function topLevel(cwd) {
  try {
    return git(cwd, ["rev-parse", "--show-toplevel"]);
  } catch {
    return null;
  }
}

function hasOriginMain(cwd) {
  try {
    git(cwd, ["rev-parse", "--verify", "--quiet", "origin/main^{commit}"]);
    return true;
  } catch {
    return false;
  }
}

// The rule files that origin/main changed since the checkout branched off and that still differ in the
// working tree, or null when there are none. A branch that edits a rule file itself is ahead, not stale.
// Without a merge base (a shallow clone) the checkout cannot show it has main's rules, so every rule
// file that differs from origin/main counts.
export async function staleRules(start, { fetchTimeout = FETCH_TIMEOUT_MS } = {}) {
  // Pathspecs are relative to the directory git runs in, and a session may start in a subdirectory.
  const cwd = topLevel(start);
  if (!cwd) return null;
  const fetched = await fetchMain(cwd, fetchTimeout);
  if (!hasOriginMain(cwd)) return null;
  const changed = (range) => lines(git(cwd, ["diff", "--no-renames", "--name-only", ...range, "--", ...RULE_PATHS]));
  const differ = changed(["origin/main"]);
  if (!hasMergeBase(cwd)) return differ.length ? { files: differ, noBase: true, fetched } : null;
  const ruleCommits = lines(git(cwd, ["rev-list", "HEAD..origin/main", "--", ...RULE_PATHS])).length;
  if (!ruleCommits) return null;
  const files = changed(["HEAD...origin/main"]).filter((f) => differ.includes(f));
  if (!files.length) return null;
  const behind = Number(git(cwd, ["rev-list", "--count", "HEAD..origin/main"]));
  return { files, behind, ruleCommits, fetched };
}

const commits = (n) => `${n} ${n === 1 ? "commit" : "commits"}`;

export function warning({ files, behind, ruleCommits, fetched, noBase }) {
  const shown = files.slice(0, MAX_FILES).join(", ") + (files.length > MAX_FILES ? ` y ${files.length - MAX_FILES} más` : "");
  const source = fetched ? "" : ` Es el origin/main del último fetch: el de ahora falló o tardó más de ${FETCH_TIMEOUT_MS / 1000} s.`;
  const state = noBase
    ? "Este checkout no comparte historia con origin/main (por ejemplo, un clon superficial) y no se puede saber si tiene sus reglas. Estos archivos de reglas difieren de main."
    : `Este checkout está ${commits(behind)} detrás de origin/main, y ${ruleCommits === 1 ? "uno de ellos cambia" : `${ruleCommits} de ellos cambian`} reglas que aquí siguen sin ese cambio.`;
  return [
    `Reglas viejas. ${state}${source}`,
    `Archivos: ${shown}.`,
    noBase
      ? "Antes de planificar, lee cada archivo con `git show origin/main:<ruta>`; para traer main a tu rama, primero `git fetch --unshallow origin`."
      : "Antes de planificar, trae main a tu rama de tarea con `git merge origin/main`, o lee cada archivo con `git show origin/main:<ruta>`.",
  ].join("\n");
}

// An argv[1] that is not a file (`node -e`) means this module was imported.
function isEntryPoint() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
}

if (isEntryPoint()) {
  try {
    const stale = await staleRules(process.env.CLAUDE_PROJECT_DIR || process.cwd());
    if (stale) {
      process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: warning(stale) } }));
    }
  } catch (error) {
    console.error(`reglas-frescas: ${error.message}`);
  }
}
