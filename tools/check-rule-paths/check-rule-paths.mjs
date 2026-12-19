#!/usr/bin/env node
// Fails when a rule file (AGENTS.md, REVIEW.md, CODING_STANDARDS.md, GLOSSARY.md, docs/, a repo
// skill's SKILL.md) cites a repo path that git does not track.
//
//   node tools/check-rule-paths/check-rule-paths.mjs
//
// A citation is a relative Markdown link, or an inline code span that is a whole relative path
// with a slash whose first segment is a tracked top-level entry or whose last segment has a file
// extension (`tools/discord-mcp/rest.mjs`, `docs/rules/`; `origin/main` and `REVIEW.md:12` are not
// citations). Spans with placeholders or globs (`<slug>`, `YYYY`, `*`) are examples, and paths git
// ignores (`.env`, `.context/`) are local files. Code fences are skipped.
// Meeting records and lesson cards are history: a path they cite may be gone on purpose. The
// registro of promoted rules is checked: an entry whose rule file or check is gone is obsolete.
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const SKIP = [/^docs\/meetings\//, /^docs\/lessons\/(?!(README|registro)\.md$)/];
const PATH_SPAN = /^(\.{0,2}\/)?[\w.-]+(\/[\w.-]+)*\/?$/;
const PLACEHOLDER = /YYYY|AAAA|\bMM\b|\bDD\b|\bNNNN\b/;
const ROOT_RULES = new Set(["AGENTS.md", "REVIEW.md", "CODING_STANDARDS.md", "GLOSSARY.md"]);
const FILE_EXT = /[^/]\.[A-Za-z0-9]{1,8}$/;

export function docsToCheck(tracked) {
  const isRule = (f) => ROOT_RULES.has(f) || (f.startsWith("docs/") && f.endsWith(".md")) || /^\.agents\/skills\/[^/]+\/SKILL\.md$/.test(f);
  return tracked.filter((f) => isRule(f) && !SKIP.some((re) => re.test(f)));
}

export function citations(markdown) {
  const out = [];
  let fenced = false;
  markdown.split("\n").forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return;
    }
    if (fenced) return;
    for (const m of line.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) out.push({ line: i + 1, kind: "link", target: m[1] });
    for (const m of line.replace(/\]\([^)]*\)/g, "]").matchAll(/`([^`]+)`/g)) out.push({ line: i + 1, kind: "code", target: m[1] });
  });
  return out;
}

function candidate(c) {
  if (c.kind === "link") {
    if (/^[a-z][a-z0-9+.-]*:/i.test(c.target) || c.target.startsWith("#")) return null;
    const raw = c.target.split("#")[0];
    try {
      return decodeURI(raw) || null;
    } catch {
      return raw; // A malformed %-escape cannot name a file: reported as broken.
    }
  }
  const t = c.target.trim().replace(/:\d+(-\d+)?$/, "");
  if (!t.includes("/") || t.startsWith("/") || !PATH_SPAN.test(t) || PLACEHOLDER.test(t)) return null;
  return t;
}

// `tracked` holds the repo's tracked files; a path exists when it is one of them or a directory of one.
export function brokenCitations(file, markdown, tracked) {
  const files = new Set(tracked);
  const dirs = new Set();
  for (const f of tracked) for (let d = dirname(f); d !== "."; d = dirname(d)) dirs.add(d);
  const top = new Set([...files, ...dirs].map((p) => p.split("/")[0]));
  const exists = (p) => {
    const n = normalize(p).replace(/\/$/, "");
    return files.has(n) || dirs.has(n);
  };
  const found = [];
  let checked = 0;
  for (const c of citations(markdown)) {
    const target = candidate(c);
    if (!target) continue;
    const fromFile = join(dirname(file), target);
    const fromRoot = normalize(target);
    if (c.kind === "code" && !top.has(fromRoot.split("/")[0]) && !FILE_EXT.test(fromRoot)) continue;
    checked++;
    if (!(exists(fromFile) || (c.kind === "code" && exists(fromRoot)))) found.push({ file, line: c.line, target: c.target });
  }
  return { checked, broken: found };
}

function ignored(root, b) {
  const path = normalize(b.target.replace(/:\d+(-\d+)?$/, ""));
  try {
    execFileSync("git", ["check-ignore", "-q", "--no-index", path], { cwd: root, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

export function run(root) {
  const tracked = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);
  const docs = docsToCheck(tracked);
  let checked = 0;
  const broken = [];
  for (const file of docs) {
    const r = brokenCitations(file, readFileSync(join(root, file), "utf8"), tracked);
    checked += r.checked;
    broken.push(...r.broken);
  }
  return { docs: docs.length, checked, broken: broken.filter((b) => !ignored(root, b)) };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
  const { docs, checked, broken } = run(root);
  // A check that measured nothing has not passed.
  if (docs === 0 || checked === 0) {
    console.error(`check-rule-paths: scanned ${docs} docs and ${checked} citations; expected some.`);
    process.exit(2);
  }
  for (const b of broken) console.error(`${b.file}:${b.line}: cites ${b.target}, which git does not track`);
  console.log(`check-rule-paths: ${docs} docs, ${checked} citations, ${broken.length} broken`);
  process.exit(broken.length ? 1 : 0);
}
