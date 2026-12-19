# Coding standards

The minimum standards for agents, people and review. Read this file before you plan or write code.
Rules for one tool or task live in `docs/rules/` (index in `AGENTS.md`).

## Scope

- Build only what the demo needs (YAGNI). No speculative abstractions, unrelated refactors or extra
  files.
- Prefer small modules with a small interface that hides the complexity. A change should touch few
  files.
- Before adding a dependency, check whether the repo or the platform already does it.

## Language

- Code, identifiers and code comments in English.
- Everything a person sees in the demo, Discord or the pitch in Spanish, with the words of
  `GLOSSARY.md`. Never show an internal id or UUID to a person; show a name, a number or a fallback
  such as "Obra sin nombre".

## Comments

- Keep comments to a minimum. Add one only when the code is hard to understand on its own.
- Never write a comment that justifies a deviation: a special case, a skipped check, a duplicated
  path or anything else that breaks a repo rule or the surrounding pattern. Agents read inline
  comments as rules and copy the exception. Fix the root cause or follow the pattern. If the
  deviation is truly needed, explain it in the PR or an ADR, never in the code.
- A comment may state a fact the code cannot show: an external limit, a contract with another system
  or an invariant that is not obvious. Name the fact, not the story of the change.
- Never reference the chat, the thread or the ticket in code. Summaries go in the PR and the thread.

## Data

- Real data first (`AGENTS.md`). Each figure keeps its source and unit next to it in the data file or
  the code that loads it.
- Demo data that is not real is named as such in its file name or field (`ejemplo`, `simulado`) and
  labeled where a person sees it.
- Secrets come from environment variables. Never hardcode them, log them or put them in fixtures.
- Dates and times are stored in UTC and shown in `America/Santiago`.

## Errors

- Do not swallow errors. No empty `catch`, no silent default where the caller needs to know.
- A call to an external service (LLM, Discord, a supplier API) has a timeout and a clear message for
  the person when it fails.

## Testing

A test is worth writing when it fails for a bug that the demo, a person or another agent would
notice, and no other check would catch it.

- Test the critical points: quantities and units (volumes, weights, money), state changes of the
  domain (an order, a task, an alert), parsing of external formats (BIM, CSV, supplier replies) and
  anything a decision of the agent depends on.
- A bug fix ships with a test that fails without the fix.
- Do not test what a type, a schema or the framework already guarantees, mocks that return what the
  test asserts, or exact copy text.
