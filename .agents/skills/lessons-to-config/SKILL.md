---
name: lessons-to-config
description: Use when a human asks to process, promote, triage or distill the lesson cards in `docs/lessons/`. Do not use to capture lessons from a session (use `lessons-learned`).
---

# Lessons to config

Turn lesson cards into the smallest durable change. Review every card, then propose at most the
ten most important groups, sorted from most to least important. Importance mixes how severe the
error is with how often it happened. The human reads the plan from the top and stops at the first
decision that is not worth applying, so the order matters as much as the content. Cards that are
not promoted stay in `docs/lessons/` and keep collecting occurrences from `lessons-learned`.

The skill runs in two phases. First it writes a plan and stops. A human of the team answers with
the decisions to apply and the cards to delete. Only then does the skill write rules and open one
PR to `main`, which the integrator merges like any other. Agents tend to add more rules than
needed, so leaving a card to wait is a good result, and every rule you add must earn its place.

Never change the three "Rules nothing overrides" in `AGENTS.md`, and never edit `docs/RUMBO.md`.

## 1. Inputs

Cards are every `.md` in `docs/lessons/` on `origin/main` except `README.md`, or the subset the
human names. Run `git fetch origin main`, list the cards with
`git ls-tree --name-only origin/main docs/lessons/` and read them with `git show origin/main:<path>`.
Cards in open PRs do not count yet. With no cards, reply "Sin tarjetas para procesar" and stop.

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
   becomes a rule. When the fix is small, plan it for this PR in its own commit, with a check that
   fails without it. Otherwise, plan a ticket thread in `#agent-chat` with a proposed responsable,
   as `lessons-learned` section 5 describes.
3. **Check, test or config.** Preferred whenever the rule is checkable or a config change removes
   the problem: a CI step, a script guard, a test. Plan to implement it when it is small.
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

If no group qualifies, write no plan and reply "Sin lecciones para proponer" with the five groups
with the highest puntaje and their scores. Then stop.

## 5. Write the plan and stop

Write the plan in Spanish to `.context/lessons-plan-YYYY-MM-DD.md` (Chile date). Do not create a
branch, edit rule files, delete cards, create ticket threads or commit in this phase.

Start with one line of counts: cards read, groups evaluated, groups selected, cards to delete,
cards waiting. Add one line with the gravedad scale and the puntaje formula. Then one numbered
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
- **Razón.** Why this gravedad, why this destination and why the rule earns its place, with what you
  verified in the code. End with the question for the human when the decision needs one.

After the sections, add: **Para eliminar** (cards to delete with ids E1, E2…, path and reason) and
**En espera** (how many cards wait, and the five with the highest puntaje).

Post the plan as a file in the work thread in `#agent-chat` (`send_message` with `files`), with the
counts and the titles with their puntaje. That copy in the thread is the source for phase 6, since
another session may apply it and `.context/` does not travel between worktrees. If the human asked
outside Discord, open a thread for it first. Ask the human to answer with the numbers to apply and
to delete, for example "aplica 1, 2 y 4; elimina 3; mantén E2". Tell them that a decision they do
not name stays waiting and comes back in the next run, but that every E card is deleted unless they
keep it with "mantén E<n>". Stop and wait. Only a human teammate's answer counts, never another
agent's. Check it on the raw message (`tools/discord-mcp/rest.mjs`, `GET
/channels/<thread>/messages/<id>`), not the display name: it has no `webhook_id`, and its `author.id`
is in the `discord_ids` of `equipo.json` (`tools/granola-sync/README.md`, kept outside the repo on
Daniel's Mac). On a laptop without that file, ask Daniel in the thread to confirm the author before
you apply anything.

## 6. Apply

When the human answers, download the plan from the thread and mark each decision as "Aplicar", "Eliminar" or "Sin revisar".
Then, in your own worktree, create `agente/<persona>/lecciones-YYYY-MM-DD` from `origin/main`:

- Read the whole destination first. Fix or remove any rule the new one contradicts or makes
  obsolete, as the plan says.
- Prefer editing an existing line over adding one. One concise line per rule, with the reason when
  it is not obvious. Write rules in English and follow `docs/rules/writing.md`.
- For every applied ticket decision, create its thread in `#agent-chat` with the format of
  `docs/agents/issue-tracker.md`, and link it in the plan, before you delete its cards.
- Delete with `git rm` the cards of every applied decision except the "En glosario" ones (keep
  them until the term is in `GLOSSARY.md` on `main`; delete them in the first run after that), the cards the human named to delete,
  and the Para eliminar cards the human did not keep. Keep every other card untouched.
- Check that every link you added resolves, and that `git diff --stat origin/main` touches only the
  lines you meant.

Commit as `docs(lessons): promote lessons YYYY-MM-DD`, with each fix or check in its own commit. Do
not run `lessons-learned` on this branch.

## 7. The PR

Open the PR to `main` with the template (`Responsable:`, `Hilo:`, `Done when:`). Title
`docs(lessons): lecciones YYYY-MM-DD`. The body is the updated plan, ending with a note that a human
chose each decision before the rules were written. Post the PR and the full head SHA in the thread
for review. The integrator merges it.

If a rule changes `docs/agents/discord-swarm.md`, announce it in `#agent-chat` after the merge.
