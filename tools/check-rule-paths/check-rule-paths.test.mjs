import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { brokenCitations, docsToCheck, run } from "./check-rule-paths.mjs";

const TRACKED = ["AGENTS.md", "REVIEW.md", "docs/rules/git.md", "docs/agents/discord-swarm.md", "tools/discord-mcp/rest.mjs"];
const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "check-rule-paths.mjs");

const broken = (file, md) => brokenCitations(file, md, TRACKED).broken.map((b) => b.target);

test("a relative link to a missing file is broken", () => {
  assert.deepEqual(broken("AGENTS.md", "See [git](docs/rules/gitt.md) and [ok](docs/rules/git.md)."), ["docs/rules/gitt.md"]);
});

test("links resolve from the citing file's directory", () => {
  assert.deepEqual(broken("docs/agents/discord-swarm.md", "[r](../../REVIEW.md) [bad](REVIEW.md)"), ["REVIEW.md"]);
});

test("a code span naming a missing repo path is broken, with or without a line number", () => {
  assert.deepEqual(broken("AGENTS.md", "Run `tools/discord-mcp/inbox.mjs` and read `tools/discord-mcp/rest.mjs:12` in `docs/rules/`."), [
    "tools/discord-mcp/inbox.mjs",
  ]);
});

test("examples, commands, URLs and non-repo paths are not citations", () => {
  const md = [
    "Branch `agente/<persona>/<slug>`, `origin/main`, `America/Santiago`, `.context/` and `tools/**`.",
    "Card `docs/lessons/YYYY-MM-DD-slug.md`, `docs/lessons/AAAA-MM-DD-slug.md`, ADR `docs/adr/NNNN-slug.md`, command `node tools/x.mjs --flag`.",
    "[web](https://example.com/a/b) [anchor](#rules) [mail](mailto:a@b.c)",
    "```sh",
    "node tools/missing/script.mjs",
    "[x](docs/missing.md)",
    "```",
  ].join("\n");
  assert.deepEqual(broken("AGENTS.md", md), []);
});

test("rule files are checked, except meeting records and lesson cards", () => {
  const files = [
    "AGENTS.md", "README.md", "REVIEW.md", "CODING_STANDARDS.md", "GLOSSARY.md", "docs/rules/git.md", "docs/meetings/m.md",
    "docs/lessons/README.md", "docs/lessons/registro.md", "docs/lessons/2026-12-19-x.md", "docs/a.png",
    ".agents/skills/enjambre/SKILL.md", ".agents/skills/enjambre/notes.md", "tools/x/README.md",
  ];
  assert.deepEqual(docsToCheck(files), [
    "AGENTS.md", "REVIEW.md", "CODING_STANDARDS.md", "GLOSSARY.md", "docs/rules/git.md",
    "docs/lessons/README.md", "docs/lessons/registro.md", ".agents/skills/enjambre/SKILL.md",
  ]);
});

test("a malformed %-escape in a link is reported, not a crash", () => {
  assert.deepEqual(broken("AGENTS.md", "See [bad](docs/rules/git%ZZ.md)."), ["docs/rules/git%ZZ.md"]);
});

test("a file path is checked even when its whole top-level folder is gone", () => {
  assert.deepEqual(broken("AGENTS.md", "Run `scripts/check.mjs` and read `gone/rules.md`, not `origin/main`."), ["scripts/check.mjs", "gone/rules.md"]);
});

function repo(files) {
  const dir = mkdtempSync(join(tmpdir(), "check-rule-paths-"));
  const git = (...a) => execFileSync("git", a, { cwd: dir, stdio: "pipe" });
  git("init", "-q");
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  git("add", "-A");
  return dir;
}

test("the CLI exits 1 and names file, line and path when a rule file cites a missing path", () => {
  const dir = repo({ "AGENTS.md": "# Agents\n\nRead [the playbook](docs/agents/swarm.md).\n", "docs/agents/other.md": "x\n" });
  assert.equal(run(dir).broken.length, 1);
  let result;
  try {
    execFileSync("node", [SCRIPT], { cwd: dir, stdio: "pipe", encoding: "utf8" });
  } catch (err) {
    result = err;
  }
  assert.equal(result?.status, 1);
  assert.match(result.stderr, /AGENTS\.md:3: cites docs\/agents\/swarm\.md/);
});

test("paths git ignores are local files, not broken citations", () => {
  const dir = repo({ ".gitignore": ".env\n.context/\n", "AGENTS.md": "Never commit `.env`; plans go to `.context/plan.md`. Read [x](docs/x.md).\n", "docs/x.md": "x\n" });
  const r = run(dir);
  assert.ok(r.checked >= 2);
  assert.deepEqual(r.broken, []);
});

test("the CLI fails when it found nothing to check instead of passing", () => {
  const dir = repo({ "AGENTS.md": "# Agents\n\nNo paths here.\n" });
  let status = 0;
  try {
    execFileSync("node", [SCRIPT], { cwd: dir, stdio: "pipe" });
  } catch (err) {
    status = err.status;
  }
  assert.equal(status, 2);
});

test("this repo's rule files cite only paths that exist", () => {
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
  const { checked, broken } = run(root);
  assert.ok(checked > 0);
  assert.deepEqual(broken, []);
});

test("a registro entry names its deleted source cards without a path, so it passes", () => {
  const entry = "## R1. X\n\n- Regla: `docs/rules/git.md`.\n- Tarjetas: 2026-12-19-slug.md (borrada).\n\n### Atajadas\n\n- 2026-12-20, `agente/diego/mapa`, PR #3: algo.\n";
  assert.deepEqual(broken("docs/lessons/registro.md", entry), []);
  assert.deepEqual(broken("docs/lessons/registro.md", "- Tarjetas: `docs/lessons/2026-12-19-slug.md`"), ["docs/lessons/2026-12-19-slug.md"]);
});
