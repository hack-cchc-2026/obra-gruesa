import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clashes, declaredPaths, templateErrors } from './choques.mjs';

const pr = (number, { files = [], body = '', base = 'main', head = `rama-${number}` } = {}) => ({
  number, title: `PR ${number}`, baseRefName: base, headRefName: head, isDraft: false, body,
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

const MERGED = new Set(['rama-mergeada']);

test('an older PR whose stack ends on a merged branch: its file list only warns', () => {
  const stale = pr(44, { files: ['docs/agents/discord-swarm.md'], base: 'rama-mergeada' });
  const found = clashes(pr(81, { files: ['docs/agents/discord-swarm.md'] }), [stale], MERGED);
  assert.deepEqual(found.map((p) => [p.number, p.shared, p.stale]), [[44, [], ['docs/agents/discord-swarm.md']]]);
});

test('what an older PR on a merged branch reserves in Archivos: still clashes', () => {
  const stale = pr(44, { body: 'Archivos: prototipo/', files: ['prototipo/app.js'], base: 'rama-mergeada' });
  const found = clashes(pr(81, { files: ['prototipo/app.js'] }), [stale], MERGED);
  assert.deepEqual(found.map((p) => [p.number, p.shared, p.stale]), [[44, ['prototipo/app.js ~ prototipo/'], ['prototipo/app.js']]]);
});

test('an older PR into a branch that never had a PR (long-lived) clashes with a PR into main', () => {
  const older = pr(75, { files: ['prototipo/recorridos/README.md'], base: 'agente/diego/recorridos' });
  const found = clashes(pr(80, { files: ['prototipo/recorridos/README.md'] }), [older], MERGED);
  assert.deepEqual(found.map((p) => [p.number, p.shared, p.stale]), [[75, ['prototipo/recorridos/README.md'], []]]);
});

test('a PR on a base that no open PR heads still clashes with an older PR into main', () => {
  const intoMain = pr(31, { body: 'Archivos: prototipo/' });
  const stale = pr(67, { files: ['prototipo/recorridos/web/app.js'], base: 'rama-mergeada' });
  assert.deepEqual(numbers(clashes(stale, [intoMain])), [31]);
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
    writeFileSync(join(dir, 'merged.json'), JSON.stringify(merged.map((headRefName) => ({ headRefName }))));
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
  assert.match(warned.stdout, /::warning .*rama-mergeada.*gh api -X PATCH repos\/o\/r\/pulls\/44 -f base=main/);
  const stack = runCli(pr(90, { body: filled, base: 'p' }), [pr(89, { body: filled, base: 'q', head: 'p' })]);
  assert.match(stack.stdout, /::warning .*termina en q \(PR #89\).*pulls\/89 -f base=main/);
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

test('the CLI warns, without failing, about an overlap with an older PR on a merged branch', () => {
  const stale = pr(44, { files: ['docs/agents/discord-swarm.md'], base: 'rama-mergeada' });
  const { status, stdout } = runCli(pr(81, { body: filled, files: ['docs/agents/discord-swarm.md'] }), [stale], { merged: ['rama-mergeada'] });
  assert.equal(status, 0);
  assert.match(stdout, /::warning title=Posible choque con base mergeada::El PR #44 .*docs\/agents\/discord-swarm\.md.*rama-mergeada.*pulls\/44 -f base=main/);
  assert.doesNotMatch(stdout, /::error/);
});

test('the CLI fails a PR whose stack ends on a merged branch with the fix, not with a clash list', () => {
  const intoMain = pr(31, { body: 'Archivos: docs/agents/' });
  const self = pr(90, { body: filled, files: ['docs/agents/discord-swarm.md'], base: 'p' });
  const { status, stdout } = runCli(self, [intoMain, pr(89, { body: filled, base: 'rama-mergeada', head: 'p' })], { merged: ['rama-mergeada'] });
  assert.equal(status, 1);
  assert.match(stdout, /::error title=Base ya mergeada::La pila de este PR termina en rama-mergeada \(PR #89\).*pulls\/89 -f base=main/);
  assert.doesNotMatch(stdout, /Choque de archivos/);
});

test('importing the module with an argv[1] that is not a file does not throw', () => {
  const url = new URL('./choques.mjs', import.meta.url).href;
  const out = execFileSync(process.execPath, ['-e', `import(${JSON.stringify(url)}).then((m) => console.log(m.templateErrors('').length))`, 'x'], { encoding: 'utf8' });
  assert.equal(out.trim(), '3');
});
