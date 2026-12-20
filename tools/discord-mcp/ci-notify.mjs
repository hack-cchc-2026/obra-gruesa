// Decides whether .github/workflows/discord-notify.yml posts a failed CI run to Discord.
// Run directly, it prints why the run is skipped (nothing when it must be posted) and exits
// nonzero when it cannot read the run history from GitHub. With `hilo`, it prints the thread link
// of the PR body on stdin.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DISCORD_LINK } from "./agent-inbox.mjs";

const FAILED = new Set(["failure", "timed_out", "startup_failure"]);
const NOT_A_RESULT = new Set(["cancelled", "skipped"]);

// run: this attempt. earlierAttempts: conclusions of attempts 1..n-1 of the same run.
// sameCommitRuns: completed runs of the workflow on the same head SHA, each with its latest attempt.
// A re-run keeps the run id, head SHA and created_at, so it never shows up in sameCommitRuns.
export function skipReason(run, { earlierAttempts, sameCommitRuns }) {
  // Only the attempt just before counts: red, green, red again must notify the third time.
  const previousAttempt = earlierAttempts.filter((conclusion) => !NOT_A_RESULT.has(conclusion)).at(-1);
  if (FAILED.has(previousAttempt) && FAILED.has(run.conclusion)) {
    return `The previous attempt of run ${run.id} already failed on this commit.`;
  }
  const previous = sameCommitRuns
    .filter((other) => other.id !== run.id && other.created_at < run.created_at && !NOT_A_RESULT.has(other.conclusion))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .at(-1);
  if (previous?.conclusion === run.conclusion) {
    return `The previous CI run on this commit had the same result (${run.conclusion}).`;
  }
}

// The link on the PR's `Hilo:` line, cut to the server and channel when it points to a message.
const HILO_LINK = new RegExp(String.raw`^Hilo:.*?(${DISCORD_LINK}\d+\/\d+)(?!\d)`, "im");
export const hiloLink = (body = "") => body.match(HILO_LINK)?.[1];

function history(env) {
  const api = (path, jq) => JSON.parse(execFileSync("gh", ["api", path, "--jq", jq], { encoding: "utf8", timeout: 30_000 }));
  const repo = env.GITHUB_REPOSITORY;
  const run = { id: Number(env.RUN_ID), attempt: Number(env.RUN_ATTEMPT), created_at: env.RUN_CREATED, conclusion: env.CONCLUSION };
  if (!Number.isSafeInteger(run.id) || !Number.isSafeInteger(run.attempt) || run.attempt < 1 || !run.created_at) {
    throw new Error("RUN_ID, RUN_ATTEMPT and RUN_CREATED must describe the CI run.");
  }
  const earlierAttempts = [];
  for (let attempt = 1; attempt < run.attempt; attempt++) {
    earlierAttempts.push(api(`repos/${repo}/actions/runs/${run.id}/attempts/${attempt}`, "{conclusion}").conclusion);
  }
  const sameCommitRuns = api(
    `repos/${repo}/actions/workflows/${env.WORKFLOW_ID}/runs?head_sha=${env.HEAD_SHA}&status=completed&per_page=50`,
    "[.workflow_runs[] | {id, created_at, conclusion}]",
  );
  return { run, earlierAttempts, sameCommitRuns };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv[2] === "hilo") {
      const link = hiloLink(readFileSync(0, "utf8"));
      if (link) console.log(link);
      process.exit(0);
    }
    const { run, ...runs } = history(process.env);
    const reason = skipReason(run, runs);
    if (reason) console.log(reason);
  } catch (error) {
    console.error(`ci-notify: ${error.message}`);
    process.exit(1);
  }
}
