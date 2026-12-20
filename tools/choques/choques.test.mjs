import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clashes, declaredPaths, templateErrors } from './choques.mjs';

const pr = (number, { files = [], body = '', base = 'main', baseOid = `tip-${base}`, head = `rama-${number}` } = {}) => ({
  number, title: `PR ${number}`, baseRefName: base, baseRefOid: baseOid, headRefName: head, isDraft: false, body,
  files: files.map((path) => ({ path })),
});
const numbers = (found) => found.map((p) => p.number);

test('lesson cards never clash, even under a folder reservation', () => {
  const card = 'docs/lessons/2026-12-19-releer-el-repo-tras-un-pull.md';
  const older = pr(19, { files: [card], body: 'Archivos: docs/' });
  const newer = pr(20, { files: [card, 'docs/lessons/2026-12-19-otra.md'], body: `Archivos: ${card}` });
  assert.deepEqual(clashes(newer, [older]), []);
});

test('a lesson-folder reservation still clashes on a file that is not a dated card', () => {
  const older = pr(20, { files: ['docs/lessons/registro.md'] });
  const newer = pr(26, { body: 'Archivos: docs/lessons/' });
  assert.deepEqual(clashes(newer, [older])[0].shared, ['docs/lessons/registro.md ~ docs/lessons/']);
});

test('only an older PR makes this one red', () => {
  const self = pr(17, { files: ['docs/agents/discord-swarm.md'] });
  const older = pr(16, { files: ['docs/agents/discord-swarm.md'] });
  const newer = pr(19, { files: ['docs/agents/discord-swarm.md'] });
  assert.deepEqual(numbers(clashes(self, [older, newer])), [16]);
});

test('a folder reserved only in Archivos: clashes with a file inside it', () => {
  const older = pr(15, { files: ['tools/discord-mcp/server.mjs'] });
  const draft = pr(18, { body: 'Responsable: X\nArchivos: tools/discord-mcp/\nEstado: tomado por X' });
  assert.deepEqual(clashes(draft, [older])[0].shared, ['tools/discord-mcp/server.mjs ~ tools/discord-mcp/']);
});

test('a chain of three stacked PRs does not clash, and a PR outside it still does', () => {
  const a = pr(30, { files: ['x.md'], head: 'a' });
  const b = pr(31, { files: ['x.md'], base: 'a', head: 'b' });
  const c = pr(32, { files: ['x.md'], base: 'b', head: 'c' });
  const outside = pr(29, { files: ['x.md'] });
  assert.deepEqual(numbers(clashes(c, [a, b, outside])), [29]);
});

// rama-mergeada merged into main at its current tip.
const MERGED = [{ headRefName: 'rama-mergeada', headRefOid: 'tip-rama-mergeada', baseRefName: 'main' }];

test('an older PR whose stack ends on a merged branch still clashes, and says which PR to set back', () => {
  const stale = pr(44, { files: ['docs/agents/discord-swarm.md'], base: 'rama-mergeada' });
  const found = clashes(pr(81, { files: ['docs/agents/discord-swarm.md'] }), [stale], MERGED);
  assert.deepEqual(found.map((p) => [p.number, p.shared, p.mergedInto]), [[44, ['docs/agents/discord-swarm.md'], { number: 44, branch: 'rama-mergeada', into: 'main' }]]);
});

test('an older PR into a branch that never had a PR (long-lived) clashes with a PR into main', () => {
  const older = pr(75, { files: ['prototipo/recorridos/README.md'], base: 'agente/diego/recorridos' });
  const found = clashes(pr(80, { files: ['prototipo/recorridos/README.md'] }), [older], MERGED);
  assert.deepEqual(found.map((p) => [p.number, p.shared, p.mergedInto]), [[75, ['prototipo/recorridos/README.md'], undefined]]);
});

test('a PR on a base that no open PR heads still clashes with an older PR into main', () => {
  const intoMain = pr(31, { body: 'Archivos: prototipo/' });
  const stale = pr(67, { files: ['prototipo/recorridos/web/app.js'], base: 'rama-mergeada' });
  assert.deepEqual(numbers(clashes(stale, [intoMain], MERGED)), [31]);
});

test('two PRs into the same branch that is not main still clash', () => {
  const older = pr(75, { files: ['prototipo/recorridos/README.md'], base: 'agente/diego/recorridos' });
  const newer = pr(77, { files: ['prototipo/recorridos/README.md'], base: 'agente/diego/recorridos' });
  assert.deepEqual(numbers(clashes(newer, [older])), [75]);
});

const filled = 'Responsable: Claude de Diego\nHilo: https://discord.com/channels/1/2\nDone when: CI verde';

test('template lines: the placeholders and "sin hilo" are missing lines', () => {
  const template = readFileSync(new URL('../../.github/pull_request_template.md', import.meta.url), 'utf8');
  assert.deepEqual(templateErrors(template), ['Responsable:', 'Hilo:', 'Done when:']);
  assert.deepEqual(templateErrors(filled.replace(/Hilo: .*/, 'Hilo: sin hilo')), ['Hilo:']);
  assert.deepEqual(templateErrors(`**Archivos:** x.md\n${filled}`), []);
  assert.deepEqual(templateErrors(null), ['Responsable:', 'Hilo:', 'Done when:']);
});

const withHilo = (link) => templateErrors(filled.replace(/Hilo: .*/, `Hilo: ${link}`));

test('Hilo: takes a thread link from the ptb, canary and discordapp hosts', () => {
  assert.deepEqual(withHilo('https://ptb.discord.com/channels/1/2'), []);
  assert.deepEqual(withHilo('<https://discordapp.com/channels/1/2>'), []);
});

test('template lines in bold or as list items are missing: the inbox and the CI notifier would not read them', () => {
  assert.deepEqual(templateErrors('**Responsable:** Claude\n- Hilo: https://discord.com/channels/1/2\n**Done when:** CI verde'), ['Responsable:', 'Hilo:', 'Done when:']);
});

test('Hilo: rejects a message link', () => {
  assert.deepEqual(withHilo('https://discord.com/channels/1/2/3'), ['Hilo:']);
});

test('Archivos: parsing', () => {
  assert.deepEqual(declaredPaths('**Archivos:** ./Makefile, `docs/x.md`.'), ['Makefile', 'docs/x.md']);
  assert.deepEqual(declaredPaths('**Archivos**: AGENTS.md (regla 1, frase), docs/a.md (§3)'), ['AGENTS.md', 'docs/a.md']);
  assert.deepEqual(declaredPaths('Archivos: RUTAS-QUE-VAS-A-EDITAR'), []);
  assert.deepEqual(declaredPaths('<!-- Archivos: README.md -->\nDone when: Archivos: no'), []);
});

function runCli(self, open, { script = new URL('./choques.mjs', import.meta.url).pathname, merged } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'choques-'));
  writeFileSync(join(dir, 'self.json'), JSON.stringify(self));
  writeFileSync(join(dir, 'open.json'), JSON.stringify(open));
  const args = [script, join(dir, 'self.json'), join(dir, 'open.json')];
  if (merged) {
    writeFileSync(join(dir, 'merged.json'), JSON.stringify(merged));
    args.push(join(dir, 'merged.json'));
  }
  try {
    const stdout = execFileSync(process.execPath, args, {
      encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: '', GITHUB_RUN_ID: '', GITHUB_REPOSITORY: 'o/r' },
    });
    return { status: 0, stdout };
  } catch (error) {
    return { status: error.status, stdout: error.stdout };
  }
}

test('the CLI exits 1 and names the older PR and the paths', () => {
  const { status, stdout } = runCli(pr(21, { body: `${filled}\nArchivos: tools/discord-mcp/` }),
    [pr(19, { files: ['tools/discord-mcp/inbox.mjs'] })]);
  assert.equal(status, 1);
  assert.match(stdout, /::error title=Choque de archivos::Este PR #21 .*PR #19 «PR 19» \[rama-19\]: tools\/discord-mcp\/inbox\.mjs ~ tools\/discord-mcp\//);
});

test('the CLI fails on a missing template line and only warns on a base that is not an open PR', () => {
  const stale = pr(44, { body: filled, base: 'rama-mergeada' });
  const warned = runCli(stale, []);
  assert.equal(warned.status, 0);
  assert.match(warned.stdout, /::warning .*rama-mergeada.*gh api -X PATCH repos\/o\/r\/pulls\/44 -f base=<esa rama>/);
  const stack = runCli(pr(90, { body: filled, base: 'p' }), [pr(89, { body: filled, base: 'q', head: 'p' })]);
  assert.match(stack.stdout, /::warning .*termina en q \(PR #89\).*pulls\/89 -f base=/);
  assert.doesNotMatch(stack.stdout, /pulls\/90/);
  const failed = runCli(pr(45, { body: filled.replace(/Hilo: .*/, 'Hilo: sin hilo') }), []);
  assert.equal(failed.status, 1);
  assert.match(failed.stdout, /::error title=Plantilla del PR::.*Hilo:/);
});

test('the CLI still checks when called through a symlink', () => {
  const dir = mkdtempSync(join(tmpdir(), 'choques-link-'));
  const link = join(dir, 'choques.mjs');
  symlinkSync(new URL('./choques.mjs', import.meta.url).pathname, link);
  const { status, stdout } = runCli(pr(21, { body: `${filled}\nArchivos: tools/discord-mcp/` }),
    [pr(19, { files: ['tools/discord-mcp/inbox.mjs'] })], { script: link });
  assert.equal(status, 1);
  assert.match(stdout, /Choque de archivos/);
});

test('the CLI fails an overlap with an older PR on a merged branch, naming the PR to set back', () => {
  const stale = pr(44, { files: ['docs/agents/discord-swarm.md'], base: 'rama-mergeada' });
  const { status, stdout } = runCli(pr(81, { body: filled, files: ['docs/agents/discord-swarm.md'] }), [stale], { merged: MERGED });
  assert.equal(status, 1);
  assert.match(stdout, /::error title=Choque de archivos::.*PR #44 .*docs\/agents\/discord-swarm\.md \(su pila termina en rama-mergeada.*pulls\/44 -f base=main/);
});

test('a PR whose stack ends on a merged branch is told where to set its base, and clashes still fail', () => {
  const intoMain = pr(31, { body: 'Archivos: docs/agents/' });
  const self = pr(90, { body: filled, files: ['docs/agents/discord-swarm.md'], base: 'p' });
  const { status, stdout } = runCli(self, [intoMain, pr(89, { body: filled, base: 'rama-mergeada', head: 'p' })], { merged: MERGED });
  assert.equal(status, 1);
  assert.match(stdout, /::warning title=Base ya mergeada::La pila de este PR termina en rama-mergeada \(PR #89\).*ya mergeado en main.*pulls\/89 -f base=main/);
  assert.match(stdout, /::error title=Choque de archivos::.*PR #31/);
});

test('a rolling branch that kept moving after its PR merged is not called merged', () => {
  const rumbo = [{ headRefName: 'agente/daniel/rumbo', headRefOid: 'tip-viejo', baseRefName: 'main' }];
  const { status, stdout } = runCli(pr(81, { body: filled, base: 'agente/daniel/rumbo', baseOid: 'tip-nuevo' }), [], { merged: rumbo });
  assert.equal(status, 0);
  assert.doesNotMatch(stdout, /Base ya mergeada/);
  assert.match(stdout, /Base sin PR abierto/);
});

test('a branch merged into another open branch: the advice names that branch, not main', () => {
  const a = pr(60, { body: filled, head: 'a' });
  const c = pr(62, { body: filled, base: 'b' });
  const merged = [{ headRefName: 'b', headRefOid: 'tip-b', baseRefName: 'a' }];
  const { stdout } = runCli(c, [a], { merged });
  assert.match(stdout, /::warning title=Base ya mergeada::La base b es la rama de un PR ya mergeado en a\..*pulls\/62 -f base=a /);
});

test('importing the module with an argv[1] that is not a file does not throw', () => {
  const url = new URL('./choques.mjs', import.meta.url).href;
  const out = execFileSync(process.execPath, ['-e', `import(${JSON.stringify(url)}).then((m) => console.log(m.templateErrors('').length))`, 'x'], { encoding: 'utf8' });
  assert.equal(out.trim(), '3');
});

test('CI tolerates only a failed merged lookup and still checks paths', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'choques-ci-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const workflow = readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8');
  const step = workflow.match(/^ +gh pr view [\s\S]*?^ +node tools\/choques\/choques\.mjs .*$/m)[0];
  const mock = `
    gh() {
      case "$*" in
        *"pr view"*) echo "$SELF" ;;
        *"--state open"*) echo "$OPEN"; [ "$FAIL" != open ] ;;
        *"--state merged"*) echo "$MERGED"; [ "$FAIL" != merged ] ;;
        *) return 2 ;;
      esac
    }
  `;
  const run = (FAIL, open = []) => spawnSync('bash', ['-e', '-c', mock + step], {
    cwd: new URL('../../', import.meta.url), encoding: 'utf8',
    env: {
      PATH: process.env.PATH, RUNNER_TEMP: dir, FAIL, PR: '81', REPO: 'test/repo',
      SELF: JSON.stringify(pr(81, { body: filled, files: ['x.md'] })),
      OPEN: JSON.stringify(open), MERGED: JSON.stringify(MERGED),
    },
  });

  const fallback = run('merged');
  assert.equal(fallback.status, 0, fallback.stderr);
  assert.match(fallback.stdout, /::warning/);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'merged.json'), 'utf8')), []);
  const clash = run('merged', [pr(44, { files: ['x.md'] })]);
  assert.equal(clash.status, 1);
  assert.match(clash.stdout, /::error.*#44/);
  assert.equal(run('open').status, 1);
  const success = run('');
  assert.equal(success.status, 0, success.stderr);
  assert.doesNotMatch(success.stdout, /::warning/);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'merged.json'), 'utf8')), MERGED);
});
