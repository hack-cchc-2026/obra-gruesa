import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compareWalkthroughs } from './comparar.mjs';

const fixture = name => JSON.parse(readFileSync(new URL(`../data/fixtures/${name}.json`, import.meta.url)));

test('compares both fixture walkthroughs, including every evidence field', () => {
  assert.deepEqual(
    compareWalkthroughs(fixture('front_states.r1'), fixture('front_states.r2').reverse()),
    fixture('changes'),
  );
});

test('distinguishes retrogression from a reading missing on either side', () => {
  const state = (item_id, state) => ({
    kind: 'partida', front_id: 'F01', item_id, constraint_id: null, state, confidence: 0.8,
  });
  const changes = compareWalkthroughs(
    [state('P1', 'terminado'), state('P2', 'en_curso')],
    [state('P1', 'en_curso'), state('P3', 'terminado')],
  );
  assert.deepEqual(changes.map(({ from, to, verdict }) => [from, to, verdict]), [
    ['terminado', 'en_curso', 'retroceso'],
    ['en_curso', 'no_visto', 'no_visto'],
    ['no_visto', 'terminado', 'no_visto'],
  ]);
});
