# PR review checklist

The checklist for reviewing Obra Gruesa pull requests, for people and for agents (`/code-review`,
Code Reviewer bots, any session asked for a verdict). When a review misses something that matters,
the reviewer reports the miss in the task thread; the responsable's orchestrator passes it to the
next `lessons-learned` run, and `lessons-to-config` adds the line here after a human approves it.
Reviewers never run `lessons-learned` themselves.

Every finding cites an item from this file or a repo rule: `AGENTS.md`, `CODING_STANDARDS.md`, the
`docs/rules/` files listed in the `AGENTS.md` index, or `docs/agents/discord-swarm.md`. When a repo
rule and this file disagree, the repo rule wins. Cards in `docs/lessons/` are not rules.

Review the exact head SHA. A new commit needs a new verdict.

## Checklist

Failure in this repo means the demo breaks or misleads in front of the jury: a page or a call that
fails live, a figure with no source, or a secret on screen. That is always `important`.

### The three rules

- No secret, token, key or `.env` content in code, logs, screenshots, PR text or fixtures.
- Every "works", "done" or figure in the PR body or the demo has evidence: a command with its output,
  a full SHA, an inspected screenshot or a measurement. Unverified claims say "no verificado" (or
  "not verified" in English text).
- The PR goes to `main` through the integrator. Nothing pushes to `main` directly.

### Rumbo and scope

- Product code exists only when a vigente decision on `main` picked the problem
  (`git show origin/main:docs/RUMBO.md`). Before that, only research, cheap tests and tooling.
- The change does what the thread's "Done when" asks. Nothing is missing or half done.
- No extra features, abstractions or config for cases the demo does not need.

### Pull request

- The body follows `.github/pull_request_template.md`, with `Responsable:`, `Hilo:` and
  `Done when:` filled. The `Hilo:` link opens the work thread.
- The branch is `agente/<persona>/<slug>` and touches only the files claimed in the thread, plus
  lesson cards in `docs/lessons/`.

### Data and domain

- Figures come from a real, named source with a unit (m³, kg, CLP, días). Demo data that is not real
  is labeled as such where a person sees it.
- User-facing text uses the words of `GLOSSARY.md` and none of its `_Avoid_` terms.
- Times shown to people are in Chile time (`America/Santiago`).

### Correctness

- Empty, missing and boundary inputs that a real caller can send give correct results.
- Errors are not swallowed. No empty `catch`, no silent default where the caller needs to know.
- A bug fix addresses the root cause, not the symptom.
- If a bug is part of a pattern, say so, so every case gets fixed.
- Calls to external services (Discord, LLM APIs, proveedores) handle failure and rate limits
  without crashing the demo.

### Demo and UI

- A change to something a person sees comes with a screenshot or video from the running app, not
  from a mockup (`docs/rules/ui.md`).
- User-facing text is in Spanish and follows `docs/rules/writing.md`.

### Maintainability

- No comment justifies a special case or a skipped check (`CODING_STANDARDS.md`).
- A change that makes a statement in `AGENTS.md`, `CODING_STANDARDS.md`, `docs/rules/` or
  `docs/agents/` outdated updates that file in the same PR.

## Do not report

- Anything `scripts/check.sh` (CI runs it), a linter, a formatter or a typecheck already catches.
- Style nits, naming taste and "I would have done it differently".
- A null or edge path that no real caller reaches. Cite the caller that would.
- Code that follows an existing pattern in the repo and breaks no rule.
- Generic "add more tests" without a concrete risk.
- Problems that existed before the PR. Report them as `pre-existing` only when the PR touches that
  code or makes it worse.

## Severity and verdict

- `important`: blocks merge. Wrong behavior, an unmet "Done when", a broken rule above, a secret,
  an invented figure.
- `nit`: does not block merge. At most 5 per review. Count the rest.
- `pre-existing`: already on `main` and outside the PR's scope. Never blocks.

Post the verdict in the Discord thread, naming the responsable, with the full SHA
(`docs/agents/discord-swarm.md`, section 3): `Ship` with no `important` findings, `Fix first` with
at least one, `Hold` when the PR should not merge as designed. For each `important` finding, give
the defect, the case that shows it and the file and line as evidence.

Only a post in the thread counts as a verdict. If a reviewer can post only on GitHub (a review bot),
the responsable's orchestrator copies its findings into the thread and names the reviewer. Those
findings are input, not a verdict: a session reviewer checks them and gives the verdict.
