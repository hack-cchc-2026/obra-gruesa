// Clash check of the CI workflow: a PR fails when an older open PR changes or reserves one of its paths.
// Usage: node tools/choques/choques.mjs <self.json> <open.json>
//   self.json: `gh pr view --json number,baseRefName,headRefName,body,files`
//   open.json: `gh pr list --state open --json number,title,baseRefName,headRefName,isDraft,body,files`
import { readFileSync, appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TEMPLATE_PLACEHOLDER = 'RUTAS-QUE-VAS-A-EDITAR';
const PATH_TOKEN = /^[A-Za-z0-9._/@+-]+$/;

// Any PR may add a lesson card or an occurrence to one, so dated cards never reserve or clash.
export function isLessonCard(path) {
  return /^docs\/lessons\/\d{4}-\d{2}-\d{2}-[^/]+\.md$/.test(path);
}

export function declaredPaths(body) {
  const paths = [];
  for (const line of (body ?? '').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:[-*]\s+)?\**Archivos\**\s*:\s*\**\s*(.*)$/i);
    if (!m) continue;
    const list = m[1].replace(/\([^)]*\)/g, ' ').replace(/[`*]/g, '');
    for (let token of list.split(/[,;\s]+/)) {
      token = token.replace(/^\.\//, '').replace(/[.:]+$/, '');
      if (token && token !== TEMPLATE_PLACEHOLDER && PATH_TOKEN.test(token)) paths.push(token);
    }
  }
  return paths;
}

export function pathsOf(pr) {
  const all = [...(pr.files ?? []).map((f) => f.path), ...declaredPaths(pr.body)];
  return [...new Set(all)].filter((p) => !isLessonCard(p));
}

function overlap(a, b) {
  if (a === b) return a;
  if (a.endsWith('/') && b.startsWith(a)) return `${b} ~ ${a}`;
  if (b.endsWith('/') && a.startsWith(b)) return `${a} ~ ${b}`;
  return null;
}

// Numbers of the PRs below `pr` in its stack: the PR whose head is its base, and so on down.
function stackBelow(pr, byHead) {
  const below = new Set();
  let base = byHead.get(pr.baseRefName);
  while (base && !below.has(base.number) && base.number !== pr.number) {
    below.add(base.number);
    base = byHead.get(base.baseRefName);
  }
  return below;
}

export function clashes(self, openPrs) {
  const byHead = new Map([...openPrs, self].map((pr) => [pr.headRefName, pr]));
  const mine = pathsOf(self);
  const below = stackBelow(self, byHead);
  const found = [];
  for (const other of openPrs) {
    if (other.number >= self.number || below.has(other.number)) continue;
    if (stackBelow(other, byHead).has(self.number)) continue;
    const shared = new Set();
    for (const b of pathsOf(other)) for (const a of mine) {
      const hit = overlap(a, b);
      if (hit) shared.add(hit);
    }
    if (shared.size) found.push({ ...other, shared: [...shared].sort() });
  }
  return found;
}

function main([selfFile, openFile]) {
  const self = JSON.parse(readFileSync(selfFile, 'utf8'));
  const openPrs = JSON.parse(readFileSync(openFile, 'utf8'));
  console.log(`Archivos de este PR: ${pathsOf(self).join(', ') || '(ninguno)'}`);
  const found = clashes(self, openPrs);
  if (!found.length) {
    console.log('Sin choques con PRs abiertos anteriores.');
    return 0;
  }
  const lines = found.map((pr) =>
    `PR #${pr.number}${pr.isDraft ? ' (borrador)' : ''} «${pr.title}» [${pr.headRefName}]: ${pr.shared.join(', ')}`);
  for (const line of lines) {
    console.log(`::error title=Choque de archivos::Este PR #${self.number} toca archivos que reservó un PR abierto anterior. ${line}`);
  }
  const rerun = process.env.GITHUB_RUN_ID ? `gh run rerun ${process.env.GITHUB_RUN_ID} --failed` : 'gh run rerun <id> --failed';
  const summary = [
    '### Choque de archivos',
    'Un PR abierto anterior ya toca o reservó estos archivos. Este PR se retira: quita esos archivos, espera el merge del otro o se apila sobre él (playbook §3).',
    `Cuando el otro PR se mergee o se cierre, vuelve a correr este check: \`${rerun}\` o edita el cuerpo del PR.`,
    '',
    ...lines.map((l) => `- ${l}`),
  ].join('\n');
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
  return 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main(process.argv.slice(2));
