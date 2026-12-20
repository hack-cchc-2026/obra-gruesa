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
import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const RULE_PATHS = ["AGENTS.md", "CLAUDE.md", "CODING_STANDARDS.md", "REVIEW.md", "GLOSSARY.md", "docs/agents/", "docs/rules/"];
export const FETCH_TIMEOUT_MS = 5000;
const MAX_FILES = 8;

const git = (cwd, args, timeout = 10_000) =>
  execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    timeout,
    stdio: ["ignore", "pipe", "ignore"],
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  }).trim();
const lines = (text) => text.split("\n").filter(Boolean);

// Offline, a slow network, a missing origin or a password prompt make the fetch fail; that is expected.
function fetchMain(cwd, timeout) {
  try {
    git(cwd, ["fetch", "--quiet", "--no-tags", "origin", "main"], timeout);
    return true;
  } catch {
    return false;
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
export function staleRules(cwd, { fetchTimeout = FETCH_TIMEOUT_MS } = {}) {
  const fetched = fetchMain(cwd, fetchTimeout);
  if (!hasOriginMain(cwd)) return null;
  const ruleCommits = lines(git(cwd, ["rev-list", "HEAD..origin/main", "--", ...RULE_PATHS])).length;
  if (!ruleCommits) return null;
  const differ = new Set(lines(git(cwd, ["diff", "--name-only", "origin/main", "--", ...RULE_PATHS])));
  const files = lines(git(cwd, ["diff", "--name-only", "HEAD...origin/main", "--", ...RULE_PATHS])).filter((f) => differ.has(f));
  if (!files.length) return null;
  const behind = Number(git(cwd, ["rev-list", "--count", "HEAD..origin/main"]));
  return { files, behind, ruleCommits, fetched };
}

const commits = (n) => `${n} ${n === 1 ? "commit" : "commits"}`;

export function warning({ files, behind, ruleCommits, fetched }) {
  const shown = files.slice(0, MAX_FILES).join(", ") + (files.length > MAX_FILES ? ` y ${files.length - MAX_FILES} más` : "");
  const source = fetched ? "" : ` Es el origin/main del último fetch: el de ahora falló o tardó más de ${FETCH_TIMEOUT_MS / 1000} s.`;
  return [
    `Reglas viejas. Este checkout está ${commits(behind)} detrás de origin/main, y ${ruleCommits === 1 ? "uno de ellos cambia" : `${ruleCommits} de ellos cambian`} reglas que aquí siguen sin ese cambio.${source}`,
    `Archivos: ${shown}.`,
    "Antes de planificar, trae main a tu rama de tarea con `git merge origin/main`, o lee cada archivo con `git show origin/main:<ruta>`.",
  ].join("\n");
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const stale = staleRules(process.env.CLAUDE_PROJECT_DIR || process.cwd());
    if (stale) {
      process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: warning(stale) } }));
    }
  } catch (error) {
    console.error(`reglas-frescas: ${error.message}`);
  }
}
