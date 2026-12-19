---
name: lessons-learned
description: Use always, without being asked, when you finish a task or an implementation, when you open a pull request ready for review, and when you mark a draft pull request as ready. Also use when the user asks to capture lessons from the session. Do not use for draft pull requests, in the middle of a task, after a session that only explored or researched without changing files, or on a pull request opened by `lessons-to-config`.
---

# Lessons learned

Capture what this session taught, as small cards in `docs/lessons/`. Capture is light. A human of
the team and the `lessons-to-config` skill decide later what becomes a rule, so never edit rule
files here.

Only this session counts. Do not mine old PRs, Discord threads or other sessions.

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
  the concrete). It becomes a card whose `suggested_layer` is `GLOSSARY.md`.
- **Bug.** The code or the tooling is wrong, and the right answer is to change it, not to remember a
  workaround. A script that needs an extra step every time or a watcher that skips messages are
  bugs. Never write a card for a bug. Handle it as section 5 says.
- **Nothing.** The cause is outside the agent's control, such as a Discord outage, the account quota
  or the user's terminal. Drop it.

## 3. Filter

Drop a lesson or domain signal when any of these holds, and keep the reason for the report:

- **Already covered.** Grep for its key terms in `AGENTS.md`, `CODING_STANDARDS.md`,
  `docs/rules/`, `REVIEW.md`, `docs/agents/`, `GLOSSARY.md`, `docs/adr/`, and the comments, tests
  and checks near the code. If a rule exists and you broke it, that is not a new lesson.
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

Then look for duplicates among the cards in `docs/lessons/` (every `.md` except `README.md`). Fetch
`origin/main` first and read the cards there too, since other laptops add cards in parallel. If this
session hit the same error an existing card describes, add one line to its `Ocurrencias` section
instead of writing a new card, in the format of section 4. Add at most one line per card per
session. A related topic is not the same error; when unsure, treat it as a new lesson and run it
through the filter.

When unsure, drop it. Cards that add noise cost a human's time.

## 4. Write one card per lesson

Path: `docs/lessons/YYYY-MM-DD-<kebab-slug>.md`, with today's date in Chile time
(`TZ=America/Santiago date +%F`) and a slug of three to six words. If the file exists, add `-2`.

Write the card in Spanish, because the team reviews it. Keep it under about 25 lines. Frontmatter
fields:

- `date`: today.
- `author`: your Discord agent name, for example `Claude de Diego · mapa`.
- `branch`: the current branch.
- `pr`: the PR number, or leave it out when there is none.
- `hilo`: the link to the work thread in `#agent-chat`, when there is one.
- `area`: the affected directories, or `transversal`.
- `source`: who surfaced it, one of `humano`, `revision`, `error`, `razonamiento`, `ci`.
- `suggested_layer`: your guess, one of `check`, `test`, `inline`, `GLOSSARY.md`,
  `docs/rules/<topic>.md`, `REVIEW.md`, `CODING_STANDARDS.md`, `docs/agents/<file>.md`,
  `AGENTS.md`, `skill:<name>`. `lessons-to-config` makes the real decision.

Body sections, in this order: `Error`, `Lección`, `Cuándo aplica`, `Evidencia`, `Ocurrencias`.
The lesson is one or two sentences an agent could act on. Evidencia quotes the source word for
word: what the human said, the review verdict or the log line. Add `file:line`, a commit SHA or a
Discord message link when there is one. Never quote a secret, a token or `.env` contents. Ocurrencias
has one line per session that hit the error, starting with this one:
`- YYYY-MM-DD, \`<branch>\`, PR #<n>: <what happened, in one line>`. Leave out the PR when there is
none.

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

## 5. Propose a ticket for each bug

For each bug, draft a ticket in Spanish and show it to the human in the report: title, problem,
evidence quoted from the session, expected result and the check that should cover it. Tickets are
threads in `#agent-chat` (`docs/agents/issue-tracker.md`). Propose a responsable: run `git blame`
on the lines that cause the bug and name the agent or person in the `Responsable:` line of the PR
that merged that commit (`gh api repos/<owner>/<repo>/commits/<sha>/pulls`).

Create the thread only after the human says yes. If the fix is small and the human asks for it now,
fix it in its own commit with a check that fails without the fix, instead of a ticket.

## 6. Commit

Stage only the cards you wrote or edited, by path (`git add -- <paths>`). Never stage other
changes. Commit on the current branch with `docs(lessons): <short summary>`. Push if the branch
tracks a remote. Cards travel in the task's own PR; they never justify a push to `main`.

If nothing survived the filter, write nothing and commit nothing.

## 7. Report

Reply in Spanish:

- **Tarjetas.** One line per card with its path and the lesson in a few words. Say which existing
  cards got a new occurrence and their new count.
- **Bugs.** The draft ticket for each bug, with the proposed responsable, and the question of
  whether to create it.
- **Descartadas.** One line per dropped signal with its reason (cubierta por `<file>`, protegida
  por `<test>`, decisión puntual, conocimiento general, fuera del control del agente, trivial, caso
  único).

With no cards and no bugs, start the reply with "Sin lecciones nuevas" and still list the dropped
signals.
