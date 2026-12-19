# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root: **look terms up, do not load it whole.** Claude Code sessions
  start with the list of term names (hook in `.claude/settings.json`); get a definition with
  `grep -n -i -A3 '^\*\*Term' GLOSSARY.md`. New terms go through the glosarista
  (`docs/agents/discord-swarm.md` §4b). Or:
- **`GLOSSARY-MAP.md`** at the repo root if it exists: it points at one `GLOSSARY.md` per context. Read each one relevant to the topic.
- **`docs/adr/`**: read ADRs that touch the area you're about to work in. In multi-context repos, also check `src/<context>/docs/adr/` for context-scoped decisions.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. They are created lazily, when a term or a decision is actually resolved, with the formats below.

## File structure

Single-context repo (most repos):

```
/
├── GLOSSARY.md
├── docs/adr/
│   ├── 0001-event-sourced-orders.md
│   └── 0002-postgres-for-write-model.md
└── src/
```

Multi-context repo (presence of `GLOSSARY-MAP.md` at the root):

```
/
├── GLOSSARY-MAP.md
├── docs/adr/                          ← system-wide decisions
└── src/
    ├── ordering/
    │   ├── GLOSSARY.md
    │   └── docs/adr/                  ← context-specific decisions
    └── billing/
        ├── GLOSSARY.md
        └── docs/adr/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (propose it in the **📖 glosario** thread with the format below; only the
glosarista edits `GLOSSARY.md`, after a human approves: `docs/agents/discord-swarm.md` §4b).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (event-sourced orders), but worth reopening because…_

## Formats

Self-contained, so any agent can follow them without extra skills (adapted from Matt Pocock's
`domain-modeling` skill).

### Glossary entry (`GLOSSARY.md`)

```md
**Term**:
One or two sentences on what it IS, not what it does.
_Avoid_: synonym, other synonym
```

Only terms specific to construction work in this project; no implementation details. Pick one word
per concept and list the rest under `_Avoid_`.

### ADR (`docs/adr/NNNN-slug.md`)

Number = highest existing + 1. Write one only when all three hold: **hard to reverse**, **surprising
without context**, and **the result of a real trade-off**. Otherwise note the decision in the work
thread.

```md
# Short title of the decision

1-3 sentences: the context, what we decided, and why.
```

Optional sections, only when they add value: `status` frontmatter
(`proposed | accepted | deprecated | superseded by ADR-NNNN`), `## Considered Options`,
`## Consequences`.
