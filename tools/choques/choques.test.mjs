import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clashes, declaredPaths } from './choques.mjs';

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

test('Archivos: parsing', () => {
  assert.deepEqual(declaredPaths('**Archivos:** ./Makefile, `docs/x.md`.'), ['Makefile', 'docs/x.md']);
  assert.deepEqual(declaredPaths('**Archivos**: AGENTS.md (regla 1, frase), docs/a.md (§3)'), ['AGENTS.md', 'docs/a.md']);
  assert.deepEqual(declaredPaths('Archivos: RUTAS-QUE-VAS-A-EDITAR'), []);
  assert.deepEqual(declaredPaths('<!-- Archivos: README.md -->\nDone when: Archivos: no'), []);
});

test('the CLI exits 1 and names the older PR and the paths', () => {
  const dir = mkdtempSync(join(tmpdir(), 'choques-'));
  writeFileSync(join(dir, 'self.json'), JSON.stringify(pr(21, { body: 'Archivos: tools/discord-mcp/' })));
  writeFileSync(join(dir, 'open.json'), JSON.stringify([pr(19, { files: ['tools/discord-mcp/inbox.mjs'] })]));
  const script = new URL('./choques.mjs', import.meta.url).pathname;
  let failure;
  try {
    execFileSync(process.execPath, [script, join(dir, 'self.json'), join(dir, 'open.json')], {
      encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: '', GITHUB_RUN_ID: '' },
    });
  } catch (error) {
    failure = error;
  }
  assert.equal(failure?.status, 1);
  assert.match(failure.stdout, /::error title=Choque de archivos::Este PR #21 .*PR #19 «PR 19» \[rama-19\]: tools\/discord-mcp\/inbox\.mjs ~ tools\/discord-mcp\//);
});
