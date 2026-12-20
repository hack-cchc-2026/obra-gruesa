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

// run: this attempt, { conclusion, finished_at, signature }. earlier: every other completed result
// on the same head SHA (the earlier attempts of this run and the latest attempt of each other run),
// in the same shape; `signature` may be missing on those. A failure is skipped only when the result
// that finished just before it on this commit failed the same way: the same failed jobs with the
// same error annotations. Green in between, or a new clash in `choques`, posts again. It cannot see
// whether the earlier notice reached Discord: when that notify run failed (red in Actions), a
// repeat of the same failure stays quiet too.
export function skipReason(run, earlier) {
  const previous = previousResult(run, earlier);
  if (!previous || !FAILED.has(previous.conclusion) || !FAILED.has(run.conclusion)) return undefined;
  if (previous.signature === undefined || previous.signature !== run.signature) return undefined;
  return `The previous CI result on this commit failed the same way (${run.conclusion}).`;
}

// The result on this commit that finished last before `run`; cancelled and skipped are not results.
export const previousResult = (run, earlier) => earlier
  .filter((other) => other.finished_at < run.finished_at && !NOT_A_RESULT.has(other.conclusion))
  .sort((a, b) => a.finished_at.localeCompare(b.finished_at))
  .at(-1);

// What failed in one attempt: its conclusion, then each failed job with its error annotations.
export function signature(conclusion, failedJobs) {
  const jobs = failedJobs.map(({ name, errors }) => `${name}: ${[...errors].sort().join(" | ")}`).sort();
  return [conclusion, ...jobs].join("\n");
}

// The link on the PR's `Hilo:` line, cut to the server and channel when it points to a message.
const HILO_LINK = new RegExp(String.raw`^Hilo:.*?(${DISCORD_LINK}\d+\/\d+)(?!\d)`, "im");
export const hiloLink = (body = "") => body.match(HILO_LINK)?.[1];

function history(env) {
  const api = (path, jq) => JSON.parse(execFileSync("gh", ["api", path, "--jq", jq], { encoding: "utf8", timeout: 30_000 }));
  const repo = env.GITHUB_REPOSITORY;
  const id = Number(env.RUN_ID);
  const attempt = Number(env.RUN_ATTEMPT);
  if (!Number.isSafeInteger(id) || !Number.isSafeInteger(attempt) || attempt < 1) {
    throw new Error("RUN_ID and RUN_ATTEMPT must describe the CI run.");
  }
  const result = (runId, n) => {
    const { status, conclusion, updated_at } = api(`repos/${repo}/actions/runs/${runId}/attempts/${n}`, "{status, conclusion, updated_at}");
    return { runId, attempt: n, status, conclusion, finished_at: updated_at };
  };
  const withSignature = (r) => {
    const failed = api(`repos/${repo}/actions/runs/${r.runId}/attempts/${r.attempt}/jobs?per_page=100`,
      `[.jobs[] | select(.conclusion == "failure" or .conclusion == "timed_out") | {id, name}]`);
    const failedJobs = failed.map(({ id: jobId, name }) => ({
      name,
      errors: api(`repos/${repo}/check-runs/${jobId}/annotations?per_page=100`, `[.[] | select(.annotation_level == "failure") | .message]`),
    }));
    return { ...r, signature: signature(r.conclusion, failedJobs) };
  };
  const run = withSignature({ ...result(id, attempt), conclusion: env.CONCLUSION });
  // Every attempt of every run on this commit: a run being re-run still has its finished attempts.
  const attempts = [];
  for (let n = 1; n < attempt; n++) attempts.push(result(id, n));
  const others = api(
    `repos/${repo}/actions/workflows/${env.WORKFLOW_ID}/runs?head_sha=${env.HEAD_SHA}&per_page=50`,
    "[.workflow_runs[] | {id, run_attempt}]",
  );
  for (const other of others.filter((r) => r.id !== id)) {
    for (let n = 1; n <= other.run_attempt; n++) attempts.push(result(other.id, n));
  }
  const earlier = attempts.filter((r) => r.status === "completed");
  // Only the result just before this one needs its signature.
  const previous = previousResult(run, earlier);
  return { run, earlier: earlier.map((other) => (other === previous && FAILED.has(other.conclusion) ? withSignature(other) : other)) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv[2] === "hilo") {
      const link = hiloLink(readFileSync(0, "utf8"));
      if (link) console.log(link);
      process.exit(0);
    }
    const { run, earlier } = history(process.env);
    const reason = skipReason(run, earlier);
    if (reason) console.log(reason);
  } catch (error) {
    console.error(`ci-notify: ${error.message}`);
    process.exit(1);
  }
}
