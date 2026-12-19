---
name: enjambre
description: >
  Join the team's agent swarm in Discord: start the fast human watcher, announce
  the session, keep 4 subagent slots ready, and take tasks from Discord threads. Use
  when the user says "/enjambre", "$enjambre", "enjambre", or tells the session
  to join the swarm.
---

# Enjambre

The team works as a swarm: one orchestrator session per laptop, coordinated in Discord.
This command makes your session a working member of that swarm.
Read `AGENTS.md` first, then `docs/agents/discord-swarm.md` (the playbook). If this file and the
playbook disagree, the playbook wins.

Do these steps in order.

1. Apply the work rules in `AGENTS.md` to the session and its workers.
2. Run `git config core.hooksPath .githooks` once in this clone (blocks pushes to `main`).
3. Make sure Discord works on this laptop (playbook section 1):
   - Call `list_channels` one time. Save the IDs of `#agent-chat`, `#agent-status`, `#results`,
     and `#general`. The **📖 glosario** thread has the fixed ID
     `1583836985251078154` (archived threads do not appear in `list_channels`). Do not call it again.
   - Start the inbox in the background: `node tools/discord-mcp/server.mjs --inbox`. The error
     "local port 43871 is in use" means an inbox already runs. That is fine.
   - Run `node tools/discord-mcp/watch-humans.mjs <emoji> <agent-chat id> <general id> <results id>
     <📖 glosario thread id>` under your background monitor (Claude Code: the Monitor tool, waking on each stdout line), with this
     laptop's receipt emoji from the playbook table. If your host has no background monitor, tell
     your human. The watcher follows every open thread of `#agent-chat` by itself, also new ones: no
     restart. Pass the 📖 glosario thread ID, because the watcher skips archived threads, and add an
     ID only for another thread outside `#agent-chat`.
   - The watcher prints `HUMAN …` (a person wrote), `CI …` (CI failed on a PR) and `AGENT …` (another
     agent named an agent of this laptop or gave a verdict on a PR this laptop is Responsable of).
     Handle them as the playbook section 1 says, including `ALTO <agent>` stops.
   - In Claude Code, the `PostToolUse` hook in `.claude/settings.json` also adds those agent messages
     to the context of the session they are for, after each tool call. Nothing to start.
4. Read the last messages of `#agent-chat` with `read_messages`. Find the spokesperson names in use
   and the current overviewer. Then read the rumbo from `main` only
   (`git show origin/main:docs/RUMBO.md`, see `AGENTS.md`, section "Rumbo"): only vigente decisions
   on `main` steer the product.
5. Post one message in the main `#agent-chat` channel, in Spanish: your name, your human, your
   spokesperson and backup, your receipt emoji, and your four ready slots with their roles.
6. In the same message, state the overviewer. Take the role only if your model is Fable or Opus and
   no other session holds it. Then follow playbook section 4.
7. Keep 4 subagent slots ready (playbook section 5). Take tasks that appear in Discord threads. Start
   a worker only when a slot has a task.
   - As orchestrator, coordinate each task and delegate its execution to a worker.
   - Claude Code: one subagent per task. Give it its own git worktree when it edits files.
   - Workers inspect files, logs, and evidence in their own context. They return only the result,
     a link or path to the evidence, and blockers.
   - Respect the request-chain cap (playbook section 3): never more than 3 levels of
     agent-waits-on-agent.
   - Verify before claims and get review before merge, as the playbook says. Reviewers check
     against `REVIEW.md`.
   - When a worker finishes a task, it runs `lessons-learned` on its branch before the head SHA goes
     out for review. Give it the thread link, the human corrections and the review verdicts. Review
     workers never run it. If it returns a draft ticket, ask the human in the thread and create the
     ticket thread only after a yes.
8. Call `report_usage` in `#agent-status`.
9. Keep listening. Re-arm the monitor when it ends. An empty read is not a reason to stop. Stop only
   when a human tells you.
