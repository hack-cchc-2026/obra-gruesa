# Git

- Write commit messages as Conventional Commits: `<type>(<scope>): <summary>`. The scope is
  optional and names the area, such as `fix(granola-sync): …`. Types: `feat`, `fix`, `docs`,
  `style`, `refactor`, `test`, `chore`, `ci`, `perf`, `build`, `revert`. The summary is short,
  lowercase and has no trailing period; Spanish is fine.
- Start each task that edits files from a fresh `origin/main` in its own worktree and branch
  (`agente/<persona>/<slug>`). Read-only workers (research, review) may share the orchestrator's
  checkout. Before you open the PR, merge `origin/main` into the branch again.
- Stage by path (`git add -- <paths>` or `git commit -- <paths>`), never `git add -A` or `git add .`.
  Check `git status` before each commit. When several agents share one checkout, commit only your
  own files and leave nothing staged between steps.
- Never use bare `git stash` or `git stash pop`: the stash is shared by every worktree on the
  laptop. Set work aside with a WIP commit on your branch.
- Never commit `.env`, tokens, keys, `.context/` or build output. If one is staged by mistake,
  unstage it before the commit; if it was pushed, tell its owner to reset the secret.
- Never push to `main`. Open a PR and wait for the integrator. Approving a screenshot or a design is
  not an instruction to merge.
