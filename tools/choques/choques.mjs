// Checks of the CI workflow. A PR fails when its body lacks a template line, or when an older open PR
// that ends on the same branch, or on main, changes or reserves one of its paths. A PR whose stack
// ends on a merged branch fails until its bottom PR is set back to main.
// Usage: node tools/choques/choques.mjs <self.json> <open.json> [merged.json]
//   self.json: `gh pr view --json number,baseRefName,baseRefOid,headRefName,body,files`
//   open.json: `gh pr list --state open --json number,title,baseRefName,baseRefOid,headRefName,isDraft,body,files`
//   merged.json: `gh pr list --state merged --json headRefName,headRefOid,baseRefName`; without it no
//   base counts as merged.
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

// The merged PR whose branch a stack ends on, when that branch has had no commit since the merge.
// GitHub diffs such a stack against the old branch, so main's later changes can show up as the PR's
// files once it merges main in. A branch with no merged PR (a long-lived integration branch), or one
// that kept moving after its PR merged (a rolling branch), is not stale.
function mergedBase(pr, byHead, merged) {
  const bottom = stackBottom(pr, byHead);
  if (bottom.baseRefName === 'main') return undefined;
  return merged.find((m) => m.headRefName === bottom.baseRefName && m.headRefOid === bottom.baseRefOid);
}

function shared(mine, theirs) {
  const hits = new Set();
  for (const b of theirs) for (const a of mine) {
    const hit = overlap(a, b);
    if (hit) hits.add(hit);
  }
  return [...hits].sort();
}

// Older open PRs that share a path with `self`. `shared` is a clash. `stale` lists overlaps that come
// only from the file list of a PR whose stack ends on a merged branch: a warning, since those files
// may be main's. Paths a PR reserves in `Archivos:` were written by its author and always clash.
export function clashes(self, openPrs, merged = []) {
  const byHead = headsOf(self, openPrs);
  const mine = pathsOf(self);
  const below = stackBelow(self, byHead);
  const found = [];
  for (const other of openPrs) {
    if (other.number >= self.number || below.has(other.number)) continue;
    if (stackBelow(other, byHead).has(self.number)) continue;
    const stale = Boolean(mergedBase(other, byHead, merged));
    const strict = shared(mine, stale ? declaredPaths(other.body).filter((p) => !isLessonCard(p)) : pathsOf(other));
    const loose = stale ? shared(mine, pathsOf(other)).filter((hit) => !strict.includes(hit)) : [];
    if (strict.length || loose.length) found.push({ ...other, shared: strict, stale: loose });
  }
  return found;
}

const retarget = (number, base = 'main') => `gh api -X PATCH repos/${process.env.GITHUB_REPOSITORY || '<repo>'}/pulls/${number} -f base=${base} (gh pr edit --base falla en este repo)`;

function main([selfFile, openFile, mergedFile]) {
  const self = JSON.parse(readFileSync(selfFile, 'utf8'));
  const openPrs = JSON.parse(readFileSync(openFile, 'utf8'));
  const merged = mergedFile ? JSON.parse(readFileSync(mergedFile, 'utf8')) : [];
  const byHead = headsOf(self, openPrs);
  console.log(`Archivos de este PR: ${pathsOf(self).join(', ') || '(ninguno)'}`);
  const missing = templateErrors(self.body);
  for (const line of missing) {
    console.log(`::error title=Plantilla del PR::Falta la línea ${line} en el cuerpo del PR #${self.number}, o tiene el texto de ejemplo de .github/pull_request_template.md.${line === 'Hilo:' ? ' Pon el link al hilo (https://discord.com/channels/<servidor>/<hilo>), no el de un mensaje; "sin hilo" no sirve.' : ''}`);
  }
  const bottom = stackBottom(self, byHead);
  const where = bottom === self ? `La base ${bottom.baseRefName}` : `La pila de este PR termina en ${bottom.baseRefName} (PR #${bottom.number}), que`;
  const mine = mergedBase(self, byHead, merged);
  if (mine) {
    // Its file list may hold main's later changes, so a clash list would name files it never touched.
    console.log(`::error title=Base ya mergeada::${where} es la rama de un PR ya mergeado en ${mine.baseRefName}. Cambia la base del PR #${bottom.number} a ${mine.baseRefName}: ${retarget(bottom.number, mine.baseRefName)}. Los choques se revisan después de ese cambio.`);
    return 1;
  }
  if (bottom.baseRefName !== 'main') {
    console.log(`::warning title=Base sin PR abierto::${where} no es la rama de un PR abierto. Si ya se mergeó, cambia la base del PR #${bottom.number} a main: ${retarget(bottom.number)}.`);
  }
  const all = clashes(self, openPrs, merged);
  for (const pr of all.filter((p) => p.stale.length)) {
    const under = stackBottom(pr, byHead);
    const into = mergedBase(pr, byHead, merged).baseRefName;
    console.log(`::warning title=Posible choque con base mergeada::El PR #${pr.number} «${pr.title}» comparte archivos con este PR (${pr.stale.join(', ')}), pero su pila termina en ${under.baseRefName}, la rama de un PR ya mergeado en ${into}: GitHub puede contar cambios de main como suyos. Cambia la base del PR #${under.number} a ${into} (${retarget(under.number, into)}) y vuelve a correr este check.`);
  }
  const found = all.filter((p) => p.shared.length);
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

// realpath: through a symlink (macOS /var -> /private/var) the URL check never matched and the CLI
// exited 0 unchecked. An argv[1] that is not a file (`node -e`) means this module was imported.
function isEntryPoint() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
}

if (isEntryPoint()) process.exitCode = main(process.argv.slice(2));
