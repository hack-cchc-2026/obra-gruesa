---
name: lessons-to-config
description: Use when a human asks to process, promote, triage or distill the lesson cards in `docs/lessons/`, when the overviewer's trigger fires (new puntaje of 10 or more, or a day since the last plan), or when a teammate closes a lessons plan with ✅. Do not use to capture lessons from a session (use `lessons-learned`).
---

# Lessons to config

Turn lesson cards into the smallest durable change. Review every card, then propose at most the
ten most important groups, sorted from most to least important. Importance mixes how severe the
error is with how often it happened. The human reads the plan from the top and stops at the first
decision that is not worth applying, so the order matters as much as the content. Cards that are
not promoted stay in `docs/lessons/` and keep collecting occurrences from `lessons-learned`.

The skill runs in two phases. First it writes a plan, posts one Discord message per decision and
stops. A human of the team reacts ✅ on each decision to apply. Only then does the skill write rules
and open one PR to `main`, which the integrator merges like any other. Agents tend to add more rules
than needed, so leaving a card to wait is a good result, and every rule you add must earn its place.

A promoted rule comes with a check whenever a script can check it, and it must keep earning its
place: each promoted rule gets an entry in `docs/lessons/registro.md` that counts how often it caught
something, and each run proposes retiring the rules that never caught anything (step 2b). This
follows [gap-trap](https://pliablepixels.github.io/gap-trap/) (a miss becomes a rule plus a check;
a periodic sweep deletes rules that never prevented anything) and Bugbot's
[learned rules](https://cursor.com/blog/bugbot-learning) (rules are promoted on signal and disabled
when the signal goes away).

Never change the three "Rules nothing overrides" in `AGENTS.md`, and never edit `docs/RUMBO.md`.

## 1. Inputs

Cards are every `docs/lessons/YYYY-MM-DD-*.md` on `origin/main`, or the subset the human names.
`README.md` and `registro.md` are not cards. Run `git fetch origin main`, list the cards with
`git ls-tree --name-only origin/main docs/lessons/` and read them with `git show origin/main:<path>`.
Cards in open PRs do not count yet. Read `docs/lessons/registro.md` too, for step 2b. Note the full
SHA of `origin/main` you read: it is the plan's base. With no cards and no rule in the registro,
post `Sin lecciones para proponer · base <full SHA>` in the thread `Lecciones` (step 5) and stop.
Use exactly that line: the trigger of step 5b recognizes only it and `Plan de lecciones`, and any
other reply would make it run again on every sweep.

## 2. Read and group

For each card, read it whole, then the code and rule files it cites. Check that the cited code
still exists and still behaves as the card says. Group cards that teach the same thing. A group
yields one decision and at most one rule. Finish this validation and the destination
classification for every card before scoring in step 4, so a card that should be deleted never
takes a place in the top ten.

Count occurrences. A card's count is the number of lines in its `Ocurrencias` section, or 1 when it
has no such section. A group's count is the sum over its cards, counting once the lines that share
a date and branch, since two laptops often write a card about the same error without seeing each
other's. Also note each card's last occurrence date.

If a card repeats an error that a rule of the registro should have caught, the rule failed: say so
in the decision, and prefer a check over rewording the rule.

## 2b. Sweep the registro

For each rule `R<n>` in `docs/lessons/registro.md`:

- **Obsolete.** Its rule text or its check no longer exists. Search for the rule's id outside the
  registro, with the parentheses so `R1` does not match `R10`:
  `git grep -nF "(R<n>)" origin/main -- . ':!docs/lessons/registro.md'`. No match, or a check path
  in the entry that `git ls-tree origin/main` does not list, means it is gone. Propose retiring the
  entry, unless its gravedad is 10: a critical rule that disappeared goes under "Críticas" with a
  proposal to restore it, never to retirement.
- **Never caught anything.** Its `Atajadas` section has no line and it was promoted more than 24
  hours before this run (the term for the hackathon). Propose retiring the rule, its check when
  nothing else uses it, and the entry. Exception: never propose retiring a rule whose gravedad is
  10; list it under "Críticas" so the human sees it.
- Otherwise it stays, and the plan shows its count.

Each proposed retirement is one decision, with id `R<n>`, outside the top ten of step 4.

## 3. Decide one destination per group

Ask first: could an agent act differently in a future session because of this, and would it fail
without it? If not, discard. Then ask whether the card describes a bug, and whether a fix in code,
config or design would make any rule unnecessary. Only then consider a rule.

Pick the first destination that fits:

1. **Discard.** Two kinds, because only one of them can change with more occurrences:
   - **Delete** the card when no future occurrence would change the answer, citing `file:line`:
     already covered by a rule, `GLOSSARY.md`, an ADR or a comment; protected by a test that fails
     if the fix is reverted; wrong or obsolete (cite the code that disproves it); outside the
     agent's control; general knowledge that would fit any project unchanged.
   - **Wait** when the card is valid but not worth a change yet: a decision that looks specific to
     one case, a low impact, or a group that is not selected in step 4. The card stays untouched.
2. **Fix or ticket.** The card describes a bug, and its "lesson" is a workaround. A bug never
   becomes a rule. When the fix is small, plan it for this PR with its check (next point).
   Otherwise, plan a ticket thread in `#agent-chat` with a proposed responsable, as
   `lessons-learned` section 5 describes.
3. **Check, test or config.** Preferred whenever the rule is checkable or a config change removes
   the problem: a CI step, a script guard, a test. When the fix is small (a few files, no new
   dependency), the rule and its check travel in the same PR. The check is a test that `node --test`
   runs (under `tools/`, so CI picks it up) and that fails on the code before the change. Plan the
   test and the red case it reproduces. Larger checks become a ticket.
4. **Inline comment.** Only for a rule about one specific symbol that code and types cannot
   express, and that no test already protects. Put it on the symbol's declaration, in plain words.
5. **`GLOSSARY.md`.** Domain knowledge that is not a coding rule, such as a construction term or
   how a process works on site. Do not edit it here: post the entry (format in
   `docs/agents/domain.md`) in the **📖 glosario** thread for the glosarista, who writes it
   (`docs/agents/discord-swarm.md` §4b), and a human approves it there like any other entry. Link
   that thread message in the plan, mark the decision "En glosario" and keep its cards until the
   term is on `main`; the next run deletes them.
6. **`docs/rules/<topic>.md`.** The default home for a coding or workflow rule that matters only in
   some tasks. A new file needs one line in the rules index of `AGENTS.md`, with its trigger written
   as the concrete actions that should open it. If the rule falls outside the trigger of an
   existing index line, widen that line too, or agents will never open the file for it.
7. **`REVIEW.md`.** Something a reviewer should check on every PR.
8. **`CODING_STANDARDS.md`.** Only a rule that applies whenever code is planned or written,
   independent of technology. If it names a framework, library or tool, it goes to `docs/rules/`.
9. **`docs/agents/discord-swarm.md`.** A rule about how agents talk, coordinate, hand off or keep
   the swarm alive. The playbook says to announce its changes in `#agent-chat` only after merge.
10. **Root `AGENTS.md`.** Only for a rule that applies in every session, whatever the task. Prove it
    in the Razón.
11. **A repo skill** in `.agents/skills/<name>/SKILL.md`, when the lesson is about how that skill
    works. Skills installed outside the repo (plugins) cannot be edited here; list those fixes in
    the plan.

If a card needs a human answer you cannot get from the code, write the question in its decision.

## 4. Score and select the ten most important groups

After validating and classifying all cards, score every group that is not deleted.

Gravedad comes from the worst harm the error caused or could cause:

- 10, crítica: a secret exposed, an invented figure or result in the demo or the pitch, a push or
  merge that skipped the integrator, `main` broken, product built without a vigente decision.
- 4, alta: a bug that reached a PR, rework after a review, a human waiting without an answer.
- 2, media: time, tokens, quota or extra steps for an agent or a human.
- 1, baja: style or a minor preference.

Puntaje = gravedad × ocurrencias.

Rank by puntaje, then by gravedad, then by the most recent occurrence. A group with a card whose
frontmatter says `priority: urgente` goes first. Select at most ten groups, each urgent or with a
puntaje of at least 2. If fewer qualify, propose fewer; do not fill the quota. Do not merge
unrelated cards into one group to raise its count.

If no group qualifies, no card is to be deleted and step 2b proposes no retirement, write no plan:
post "Sin lecciones para proponer" as step 5 says, with the five groups with the highest puntaje and
their scores. Then stop.

## 5. Write the plan and stop

Write the plan in Spanish to `.context/lessons-plan-YYYY-MM-DD.md` (Chile date). Do not create a
branch, edit rule files, delete cards, create ticket threads or commit in this phase.

Start with the base line, `Base: origin/main <full SHA>`, then one line of counts: cards read,
groups evaluated, groups selected, cards to delete, rules to retire, cards waiting. Add one line with the gravedad scale and the puntaje formula. Then one numbered
section per selected group, in the order of step 4:

```
### 1. <título>
Gravedad: <crítica|alta|media|baja> (<n>) · Ocurrencias: <n> · Puntaje: <n>
```

Then these points:

- **Tarjetas.** All source card paths.
- **Estado.** Starts as "Propuesta".
- **Lección.** What the cards teach, in one or two sentences.
- **Fuente explícita.** The exact human message, review verdict or log line the cards cite, quoted.
- **Destino.** `file:line` and the exact text you propose to add or change. For a ticket, the draft
  title and proposed responsable.
- **Check.** The test path and the case that is red before the change, or "sin check" and why no
  script can check it.
- **Razón.** Why this gravedad, why this destination and why the rule earns its place, with what you
  verified in the code. End with the question for the human when the decision needs one.

After the sections, add: **Para eliminar** (cards to delete with ids E1, E2…, path and reason),
**Para retirar** (the `R<n>` decisions of step 2b, with the reason and the promotion date),
**Críticas** (gravedad 10 rules with no catch, and the ones that disappeared, with the proposal to
restore them), and **En espera** (how many cards wait, and the five with the highest
puntaje).

Post it in the thread `Lecciones` in `#agent-chat` (search for it; create it only if it does not
exist). That thread is the record of every run, and the copy there is the source for step 6,
since another session may apply it and `.context/` does not travel between worktrees. Post, in order:

1. The summary. Its first line is exactly `Plan de lecciones YYYY-MM-DD · base <full SHA>`. Then the
   counts, the plan as a file (`send_message` with `files`), and this request: "Reacciona ✅ en cada
   decisión que quieras aplicar. Cuando termines, pon ✅ en este mensaje. Lo que quede sin ✅ vuelve
   en el próximo plan."
2. One message per selected group, starting with its number: `1. <título> · puntaje <n> · <destino>`
   and the lesson in one line.
3. When there are E cards, one message `E: eliminar E1, E2…` with one line per card. Its ✅ deletes
   all of them except the ones a teammate names in a reply "mantén E<n>".
4. One message per retirement: `R<n>. retirar: <regla> · 0 atajadas desde <fecha>`.

With nothing to propose, post only `Sin lecciones para proponer · base <full SHA>` with the five
groups with the highest puntaje, so the trigger knows this run happened. Then stop and wait.

Only a human teammate's ✅ counts, never an agent's or a bot's. Check it with
`node .agents/skills/lessons-to-config/aprobaciones.mjs <thread_id> <message_id>...`: it reads the
reactions with the bot token and counts only accounts whose `author.id` is in
`OG_EQUIPO_DISCORD_IDS` or in the `discord_ids` of `equipo.json` (`tools/granola-sync/README.md`).
It also marks a decision `editada` and never approves it when its message was edited: Discord does
not say when a ✅ was added, so an edit could postdate it. Never edit a decision message; to change
a decision, post it again and say which one it replaces. It exits 2 on a laptop that has neither
list: then ask Daniel in the thread to confirm the authors
and apply nothing until he does. Check a "mantén E<n>" reply the same way, on the raw message
(`GET /channels/<thread>/messages/<id>` through `tools/discord-mcp/rest.mjs`): no `webhook_id`, and
an `author.id` in the list.

## 5b. Trigger

Nobody has to remember to run phase 1. The overviewer (playbook §4) checks on every sweep, and once
it is configured, a Devin automation does the same on a schedule:

1. `git fetch origin main`. Read the thread `Lecciones` and take the last message that starts with
   `Plan de lecciones` or `Sin lecciones para proponer`. Its base SHA and time mark the last run.
2. Run `node .agents/skills/lessons-to-config/puntaje.mjs --desde <base SHA>` (no `--desde` when
   there was no run). It prints `nuevo`: gravedad × occurrences added since that base, with the
   gravedad each card's author estimated.
3. Run phase 1 when `nuevo` is 10 or more, or when the last run is more than 24 hours old and
   `nuevo` is above 0 or the registro has a rule to sweep. With no run yet, count the 24 hours from
   the oldest card on `main`: the last line of
   `git log --diff-filter=A --format=%cI origin/main -- docs/lessons/`. Otherwise do nothing.
4. While a plan waits for its closing ✅ (`aprobaciones.mjs` on its summary), do not post another.
   Remind the humans in the thread once a day instead, with the plan's link.
5. When a teammate puts ✅ on the summary, step 6 (apply) starts. The overviewer writes no rules
   itself: it hands step 6 to a worker with its own worktree.

**Devin automation (documented, not configured).** Devin is paused until other PRs land; Daniel
turns this on later. One automation with a schedule every 30 minutes, owner Daniel, whose preflight
runs steps 1 to 4 with the repo, the Discord bot token and `OG_EQUIPO_DISCORD_IDS`, and wakes
Software factory OG only when phase 1 is due, with the base SHA and the `nuevo` it measured. The bot runs phase 1 and stops. The
closing ✅ wakes it the same way for step 6, on branch `agente/daniel/lecciones-YYYY-MM-DD`.
Until then, the overviewer is the trigger.

## 6. Apply

When a teammate puts ✅ on the summary, download the plan from the thread and run
`aprobaciones.mjs` on the IDs of the summary and of every decision message of that plan. Mark each
decision as "Aplicar" (✅ from a teammate), "Editada" (`editada: true`: not applied; it comes back
in the next plan) or "Sin revisar" (no ✅: it waits and comes back in the next plan). Mark the E cards "Eliminar" only when the E message has a teammate's ✅, minus the ones
a teammate kept with "mantén E<n>"; without that ✅ they are "Sin revisar". The closing ✅ on the
summary approves nothing by itself. Then, in your own worktree,
create `agente/<persona>/lecciones-YYYY-MM-DD` from `origin/main`:

- Read the whole destination first. Fix or remove any rule the new one contradicts or makes
  obsolete, as the plan says.
- Prefer editing an existing line over adding one. One concise line per rule, with the reason when
  it is not obvious. Write rules in English and follow `docs/rules/writing.md`. End the line with
  its id, `(R<n>)`, taking the next free number in the registro, so a verdict and a check can cite
  it.
- When the decision has a check: commit the test first, in its own commit, and run it on that
  commit. It must fail. Keep the red output. Then commit the fix or rule, and run it green. Put both
  outputs, with their SHAs, in the PR's Evidencia. A test that passes before the change does not
  check the rule: rewrite it. The check's failure message names `R<n>`.
- Add the entry to `docs/lessons/registro.md` in the format its header shows: the rule, the check
  (or "sin check"), the source cards, the date, the gravedad and an empty `Atajadas`. Name the
  source cards by file name only, without a path or backticks: they are deleted in this PR, and
  `tools/check-rule-paths` fails on a cited path that no longer exists.
- For each approved retirement, delete the rule line, its check when nothing else uses it, and move
  the entry to `Retiradas` in one line with the id, the title, the date and the reason, with no
  path.
- For every applied ticket decision, create its thread in `#agent-chat` with the format of
  `docs/agents/issue-tracker.md`, and link it in the plan, before you delete its cards.
- Before you delete a card, compare it with the plan's base:
  `git diff --quiet <base SHA> origin/main -- <card>`. If it changed (a new occurrence came in while
  the team reviewed), do not delete it. It goes to the next plan with its new lines, and the PR says
  so.
- Delete with `git rm` the cards of every applied decision except the "En glosario" ones (keep
  them until the term is in `GLOSSARY.md` on `main`; delete them in the first run after that), the cards the human named to delete,
  and the E cards marked "Eliminar". Keep every other card untouched.
- Check that every link you added resolves, and that `git diff --stat origin/main` touches only the
  lines you meant.

Commit as `docs(lessons): promote lessons YYYY-MM-DD`, with each check and each fix in its own
commit, the check first. Do not run `lessons-learned` on this branch.

## 7. The PR

Open the PR to `main` with the template (`Responsable:`, `Hilo:`, `Done when:`). Title
`docs(lessons): lecciones YYYY-MM-DD`. The body is the updated plan, with the
red and green runs of each check, ending with a note that a human approved each decision with ✅
before the rules were written. Post the PR and the full head SHA in the thread
for review. The integrator merges it.

If a rule changes `docs/agents/discord-swarm.md`, announce it in `#agent-chat` after the merge.
