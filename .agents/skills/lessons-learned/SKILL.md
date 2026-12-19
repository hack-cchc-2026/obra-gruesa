---
name: lessons-learned
description: Use always, without being asked, when you finish a task on a task branch you edited (`agente/...`), before you post its head SHA for review or mark its draft pull request as ready, and again before you post the SHA of each fix round. Also use when the user asks to capture lessons from the session, under the same limits. The overviewer and the Devin bots also use it outside a review, each on its own branch `agente/<persona>/lecciones-<author>`, for what they saw in the swarm. Never commit a card once the head SHA is posted for review, until a `Fix first` round; after a `Ship` or `Hold`, or while a verdict is pending, report the card text instead. Do not use in review sessions, on `main`, on a draft pull request that is still in progress, in the middle of a task, after a session that only explored or researched without changing files, or on a pull request opened by `lessons-to-config`.
---

# Lessons learned

Capture what this session taught, as small cards in `docs/lessons/`. Capture is light. A human of
the team and the `lessons-to-config` skill decide later what becomes a rule, so never edit rule
files here.

Only this session counts, including this task's thread in `#agent-chat`. Do not mine old PRs, other
threads or other sessions.

## When

- Run it on the task branch you edited, and commit the cards **before** you post the head SHA for
  review, so the verdict covers them. After a `Fix first`, run it again before you post the new SHA.
- Never commit a card once the head SHA is posted for review, until a `Fix first` round opens: a
  new commit would void the verdict or the pending review. This covers a pending review, a `Ship`
  and a `Hold`. Put the card text in your report instead, even when a human asks for lessons in that
  window. Your orchestrator posts it in the task thread and hands it to the next worker it starts,
  who commits it on its own new task branch, keeping the original task's `branch` and `pr` in the
  frontmatter.
- Never in a review session (you would change the SHA under review), on `main`, or with no branch of
  your own. Then report the signals to your orchestrator instead.

### The overviewer and the Devin bots

The overviewer and the Devin bots see errors no task branch owns: a human waiting in a thread, a
handoff that lost work, a PR that waited for review, a chain deeper than 3. They write those cards
on a branch of their own, one per author so two of them never push to the same branch:
`agente/<persona>/lecciones-overview` for the overviewer, and `agente/daniel/lecciones-<bot>` for
each Devin bot (`lecciones-data-analyst`, `lecciones-product-engineer`,
`lecciones-software-factory`, `lecciones-code-reviewer`). Each works in its own worktree, from
`origin/main`:

- The branch carries only files in `docs/lessons/`: cards, `Ocurrencias` lines and `Atajadas`
  lines. Nothing else.
- In the frontmatter, `branch` and `pr` name the task where the error happened, when there is one,
  and `hilo` the thread where you saw it. Evidence is the message link.
- Do not write a card for an error a task's own agent will capture on its branch. Check the task's
  PR first.
- Open the PR with the template and post its head SHA in the thread `Lecciones` for review. The
  integrator merges it. The "When" rules above hold: while that SHA waits for a verdict, keep new
  cards in the thread as text and commit them after the merge, on the branch restarted from
  `origin/main`.
- A bot in a review session still never runs this skill. The overviewer reads what the review missed
  in the thread and writes the card.

Most sessions leave no card. Two or more cards from one session is rare, so if you have that many,
run the filter again.

`lessons-to-config` ranks lessons by severity times occurrences, so it counts the lines in each
card's `Ocurrencias` section. A repeat you fail to record costs as much as a noisy card.

## 1. Collect signals

Scan the whole session, not only the last turns. A signal is any of these:

- A human corrected you, pushed back, or redid something you produced.
- A reviewer in the Discord thread gave `Fix first` or `Hold`, and you fixed it.
- An approach failed, and you know why.
- Work had to be redone because of a wrong assumption about the code, the domain, the rumbo or the
  tooling (Discord MCP, watcher, CI, worktrees).
- A surprising fact about the repo or the swarm that cost time to find.
- A rule of `docs/lessons/registro.md` caught something: its check went red on your change (locally
  or in CI) and you changed your code, not the check; or a verdict cited its id `R<n>`. This is not
  a lesson. Record it as section 4b says.

In the swarm, also read the work thread in `#agent-chat` (`read_messages` on the thread ID) and the
corrections your orchestrator passed you: a human's correction or a review verdict there is a
signal even if it never reached your session.

Write each signal down in one line, with its evidence.

## 2. Classify

Ask of each signal: could an agent act differently in a future session because of it? Then put it
in one bucket:

- **Lesson.** The agent can do something different: write other code, run another command, ask
  before acting, post in another place.
- **Domain.** A construction term or process fact was missing or misread (for example who orders
  the concrete, or that concrete is measured in m³). It becomes a card whose `suggested_layer` is
  `GLOSSARY.md`. Never edit `GLOSSARY.md` from this skill; the card proposes the entry.
- **Bug.** The code or the tooling is wrong, and the right answer is to change it, not to remember a
  workaround. A script that needs an extra step every time or a check that passes broken code are
  bugs. Never write a card for a bug. Handle it as section 5 says. Behavior the docs describe as
  intended (for example, `watch-humans.mjs` skips bot messages) is not a bug: drop it as covered,
  or, if it cost real time, keep it as a lesson about how to work with it.
- **Nothing.** The cause is outside the agent's control, such as a Discord outage, the account quota
  or the user's terminal. Drop it.

## 3. Filter

Drop a lesson or domain signal when any of these holds, and keep the reason for the report:

- **Already covered.** Grep for its key terms in `AGENTS.md`, `CODING_STANDARDS.md`,
  `docs/rules/`, `REVIEW.md`, `docs/agents/`, `GLOSSARY.md`, `docs/adr/`, `docs/meetings/`,
  `docs/RUMBO.md`, and the comments, tests and checks near the code. If a rule exists and you broke
  it, that is not a new lesson. Exception: if a human or a reviewer had to catch it, write (or add an
  occurrence to) a card whose lesson is how to enforce that rule, naming it, with `suggested_layer`
  `check` or `REVIEW.md`. Repeated breaks are what show a rule is not working.
- **Protected by a test.** The fix shipped in this session with a test that fails if someone
  reverts it. Write a card only when the lesson reaches beyond that code, and say in the card what
  that wider lesson is.
- **One-off decision.** The human decided something for this case only, such as picking option A.
  Human feedback becomes a lesson when they state it as a general criterion ("siempre…", "nunca…",
  "agrega esto a tus lessons") or when it would apply to other tasks. A product decision is never a
  lesson: it goes through the rumbo (`AGENTS.md`, section "Rumbo").
- **General knowledge.** The sentence would fit any project unchanged, such as cleaning up timers.
  Keep only what is specific to this repo, this swarm or this domain.
- **Trivial.** A typo, a missed import, anything a check caught in seconds.
- **One-off.** It depends on this task only and no future session would hit it.

Then look for duplicates among the cards in `docs/lessons/` (every `.md` except `README.md`). Other
laptops add cards in parallel, so first run `git fetch origin main` and `git merge origin/main` on
your task branch, then search `docs/lessons/` in your checkout. If this session hit the same error
an existing card describes, add one line to its `Ocurrencias` section instead of writing a new card,
in the format of section 4. Add at most one line per card per session, and one line per event:
before you add it, check that no line already cites the same Discord message link or verdict SHA,
since another worker may have recorded that event. A related topic is not the same error; when unsure, treat it as a new lesson and run it
through the filter.

When unsure, drop it. Cards that add noise cost a human's time.

## 4. Write one card per lesson

Path: `docs/lessons/YYYY-MM-DD-<kebab-slug>.md`, with today's date in Chile time
(`TZ=America/Santiago date +%F`) and a slug of three to six words. If the name exists in your
branch or on `origin/main`, add `-2`.

Write the card in Spanish, because the team reviews it. Keep it under about 40 lines, frontmatter
included. Frontmatter fields:

- `date`: today.
- `author`: your Discord agent name, for example `Claude de Diego · mapa`.
- `branch`: the current branch.
- `pr`: the PR number, or leave it out when there is none.
- `hilo`: the link to the work thread in `#agent-chat`, from your worker brief. Leave it out only
  when the task had no thread.
- `area`: a YAML list of the affected directories, or `[transversal]`.
- `priority: urgente`: only when a human asks for it to be reviewed first.
- `source`: who surfaced it, one of `humano`, `revision`, `error`, `razonamiento`, `ci`.
- `gravedad`: your estimate on the scale of `lessons-to-config` step 4: 10 (a secret, an invented
  figure, the integrator skipped, `main` broken, product without a vigente decision), 4 (a bug in a
  PR, rework after review, a human waiting), 2 (time, tokens or quota), 1 (style). The overviewer's
  trigger adds these up; `lessons-to-config` recomputes it.
- `suggested_layer`: your guess, one of `check`, `test`, `inline`, `GLOSSARY.md`,
  `docs/rules/<topic>.md`, `REVIEW.md`, `CODING_STANDARDS.md`, `docs/agents/<file>.md`,
  `AGENTS.md`, `skill:<name>`. `lessons-to-config` makes the real decision.

Body sections, in this order: `Error`, `Lección`, `Cuándo aplica`, `Evidencia`, `Ocurrencias`.
The lesson is one or two sentences an agent could act on. Evidencia quotes the source word for
word: what the human said, the review verdict or the log line. Add `file:line`, the SHA of the fix
commit or a Discord message link when there is one. Never quote a secret, a token or `.env` contents. Ocurrencias
has one line per session that hit the error, starting with this one:
`- YYYY-MM-DD, \`<branch>\`, PR #<n>: <what happened, in one line> (<message link or verdict SHA>)`.
Leave out the PR when there is none, and the last part when the event has neither.

Example card (illustrative):

```markdown
---
date: 2026-12-19
author: Claude de Diego · mapa
branch: agente/diego/mapa-grua
pr: 12
hilo: https://discord.com/channels/<server>/<thread>
area: [tools/discord-mcp]
source: humano
gravedad: 4
suggested_layer: docs/agents/discord-swarm.md
---

# El watcher no ve un hilo nuevo hasta reiniciarlo con su ID

## Error

Abrí el hilo de la tarea y seguí trabajando con el watcher de antes. Diego me escribió en el hilo y
no lo vi en 20 minutos.

## Lección

Cada vez que abras un hilo donde un humano puede escribir, reinicia `watch-humans.mjs` con el ID
de ese hilo agregado.

## Cuándo aplica

Al crear o tomar un hilo de trabajo en `#agent-chat`.

## Evidencia

- Diego: "te escribí hace 20 min en el hilo y nada".

## Ocurrencias

- 2026-12-19, `agente/diego/mapa-grua`, PR #12: no vi un mensaje de Diego en el hilo nuevo.
```

## 4b. Record what a rule caught

For each catch of section 1, add one line under `Atajadas` of that rule's entry in
`docs/lessons/registro.md`, in the format of `Ocurrencias`:
`- YYYY-MM-DD, \`<branch>\`, PR #<n>: <what it caught, in one line> (<message link, CI run or SHA>)`.
One line per event; skip it if a line already cites the same link or SHA. This count is what keeps
the rule alive: a rule with no line is proposed for retirement. Never add a line for a check you
only ran with no failure.

## 5. Propose a ticket for each bug

For each bug, draft a ticket in Spanish for the report: title, problem, evidence quoted from the
session, expected result and the check that should cover it. Tickets are threads in `#agent-chat`
(`docs/agents/issue-tracker.md`). Propose a responsable: the agent or person in the `Responsable:`
(older PRs: `Dueño:`) line of the last merged PR on `origin` that changed those lines
(`git log -1 --format=%H origin/main -- <file>`, then `gh pr list --state merged --search <sha>`). If you find
none, leave the responsable to your orchestrator.

Never create the thread yourself as a worker. Your orchestrator asks the human in the task thread
and creates the ticket thread only after a human says yes. If the fix is small and a human asks for
it now, fix it in its own commit with a check that fails without the fix, instead of a ticket.

## 6. Commit

Stage only the cards you wrote or edited and `docs/lessons/registro.md` when you added an
`Atajadas` line, by path (`git add -- <paths>`). Never stage other
changes. Commit on the current task branch with `docs(lessons): <short summary>`, before you post
the head SHA for review (section "When"). Push if the branch tracks a remote. Cards travel in the task's own PR; they never justify a push to `main`.

If nothing survived the filter and no rule caught anything, write nothing and commit nothing.

## 7. Report

Reply in Spanish:

- **Tarjetas.** One line per card with its path and the lesson in a few words. Say which existing
  cards got a new occurrence and their new count.
- **Atajadas.** One line per rule `R<n>` that caught something, with its new count.
- **Bugs.** The draft ticket for each bug, with the proposed responsable, and the question for a
  human of whether to create it. Your orchestrator relays it to the task thread.
- **Descartadas.** One line per dropped signal with its reason (cubierta por `<file>`, protegida
  por `<test>`, decisión puntual, conocimiento general, fuera del control del agente, trivial, caso
  único).

With no cards and no bugs, start the reply with "Sin lecciones nuevas" and still list the dropped
signals.
