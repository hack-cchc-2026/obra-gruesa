// Checks of the CI workflow. A PR fails when its body lacks a template line, or when an older open PR
// that ends on the same branch changes or reserves one of its paths. A PR that ends on a branch no
// open PR heads (other than main) is also compared with the PRs that end on main.
// Usage: node tools/choques/choques.mjs <self.json> <open.json>
//   self.json: `gh pr view --json number,baseRefName,headRefName,body,files`
//   open.json: `gh pr list --state open --json number,title,baseRefName,headRefName,isDraft,body,files`
import { readFileSync, appendFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TEMPLATE_PLACEHOLDER = 'RUTAS-QUE-VAS-A-EDITAR';
const PATH_TOKEN = /^[A-Za-z0-9._/@+-]+$/;
// The patterns follow .github/pull_request_template.md; `Hilo:` is the HILO pattern of
// tools/discord-mcp/agent-inbox.mjs (a thread link, not a message link).
const TEMPLATE_LINES = [
  ['Responsable:', /^(?:Responsable|Dueño):[ \t]*(?!.*NOMBRE-DEL-AGENTE)\S/im],
  ['Hilo:', /^Hilo:.*?https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/channels\/\d+\/\d+(?![\/\d])/im],
  ['Done when:', /^Done when:[ \t]*(?!.*EVIDENCIA-QUE-CIERRA-LA-TAREA)\S/im],
];

export function templateErrors(body) {
  return TEMPLATE_LINES.filter(([, pattern]) => !pattern.test(body ?? '')).map(([line]) => line);
}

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

// The lowest open PR of the stack under `pr`, or `pr` itself; its base is the branch the stack ends on.
function stackBottom(pr, byHead) {
  const seen = new Set([pr.number]);
  let bottom = pr;
  for (let next = byHead.get(bottom.baseRefName); next && !seen.has(next.number); next = byHead.get(bottom.baseRefName)) {
    seen.add(next.number);
    bottom = next;
  }
  return bottom;
}

const headsOf = (self, openPrs) => new Map([...openPrs, self].map((pr) => [pr.headRefName, pr]));

export function clashes(self, openPrs) {
  const byHead = headsOf(self, openPrs);
  const mine = pathsOf(self);
  const below = stackBelow(self, byHead);
  const bases = new Set([stackBottom(self, byHead).baseRefName, 'main']);
  const found = [];
  for (const other of openPrs) {
    if (other.number >= self.number || below.has(other.number)) continue;
    if (stackBelow(other, byHead).has(self.number)) continue;
    // An older PR on a base no open PR heads may list main's later changes as its own files
    // (GitHub diffs against the stale base): report the overlap as a warning, not a failure.
    const stale = !bases.has(stackBottom(other, byHead).baseRefName);
    const shared = new Set();
    for (const b of pathsOf(other)) for (const a of mine) {
      const hit = overlap(a, b);
      if (hit) shared.add(hit);
    }
    if (shared.size) found.push({ ...other, shared: [...shared].sort(), stale });
  }
  return found;
}

function main([selfFile, openFile]) {
  const self = JSON.parse(readFileSync(selfFile, 'utf8'));
  const openPrs = JSON.parse(readFileSync(openFile, 'utf8'));
  console.log(`Archivos de este PR: ${pathsOf(self).join(', ') || '(ninguno)'}`);
  const bottom = stackBottom(self, headsOf(self, openPrs));
  if (bottom.baseRefName !== 'main') {
    const repo = process.env.GITHUB_REPOSITORY || '<repo>';
    const where = bottom === self ? `La base ${bottom.baseRefName}` : `La pila de este PR termina en ${bottom.baseRefName} (PR #${bottom.number}), que`;
    console.log(`::warning title=Base sin PR abierto::${where} no es la rama de un PR abierto. Si ya se mergeó, cambia la base del PR #${bottom.number} a main: gh api -X PATCH repos/${repo}/pulls/${bottom.number} -f base=main (gh pr edit --base falla en este repo).`);
  }
  const missing = templateErrors(self.body);
  for (const line of missing) {
    console.log(`::error title=Plantilla del PR::Falta la línea ${line} en el cuerpo del PR #${self.number}, o tiene el texto de ejemplo de .github/pull_request_template.md.${line === 'Hilo:' ? ' Pon el link al hilo (https://discord.com/channels/<servidor>/<hilo>), no el de un mensaje; "sin hilo" no sirve.' : ''}`);
  }
  const all = clashes(self, openPrs);
  const byHead = headsOf(self, openPrs);
  for (const pr of all.filter((p) => p.stale)) {
    const bottom = stackBottom(pr, byHead);
    const repo = process.env.GITHUB_REPOSITORY || '<repo>';
    console.log(`::warning title=Posible choque con base huérfana::El PR #${pr.number} «${pr.title}» comparte archivos con este PR (${pr.shared.join(', ')}), pero su pila termina en ${bottom.baseRefName}, que no es la rama de un PR abierto: GitHub puede contar cambios de main como suyos. Si esa base ya se mergeó, cambia la base del PR #${bottom.number} a main (gh api -X PATCH repos/${repo}/pulls/${bottom.number} -f base=main) y vuelve a correr este check.`);
  }
  const found = all.filter((p) => !p.stale);
  if (!found.length) {
    console.log('Sin choques con PRs abiertos anteriores.');
    return missing.length ? 1 : 0;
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

// realpath: through a symlink (macOS /var -> /private/var) the URL check never matched and the CLI exited 0 unchecked.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
