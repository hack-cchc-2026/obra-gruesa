import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { applyToPlan } from './aplicar.mjs';
import { compareWalkthroughs } from './comparar.mjs';

const data = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));

test('applies the compared walkthroughs to the fixture plan field for field', () => {
  const obra = data('obra');
  const changes = compareWalkthroughs(data('fixtures/front_states.r1'), data('fixtures/front_states.r2'));
  assert.deepEqual(applyToPlan({ obra, changes }), data('fixtures/plan_update'));
});

test('leaves future unstarted work unmarked and does not treat unplanned retrogression as advance', () => {
  const obra = {
    today: '2026-12-21',
    fronts: [],
    items: [
      { id: 'future', start: '2026-12-22', end: '2026-12-23' },
      { id: 'missing', start: '2026-12-21', end: '2026-12-23' },
    ],
  };
  const changes = [
    { id: 'C01', kind: 'partida', item_id: 'future', to: 'sin_empezar' },
    { id: 'C02', kind: 'fuera_de_programa', verdict: 'retroceso' },
  ];
  assert.deepEqual(applyToPlan({ obra, changes }), {
    date: obra.today,
    items: [{
      id: 'future', window: 'futura', seen_state: 'sin_empezar', seen_progress: 0,
      mark: null, evidence_change_ids: ['C01'],
      reported_progress: null, gap: null, discrepancy: null,
    }],
    constraints: [], unplanned: [], deviations: [],
  });
});

test('flags discrepancies starting at exactly 40 percentage points in either direction', () => {
  const obra = {
    today: '2026-12-21',
    fronts: [],
    items: [90, 89, 11, 10].map(reported_progress => ({
      id: String(reported_progress), start: '2026-12-21', end: '2026-12-22', reported_progress,
    })),
  };
  const changes = obra.items.map(({ id }) => ({ id, kind: 'partida', item_id: id, to: 'en_curso' }));
  const { items } = applyToPlan({ obra, changes });
  assert.deepEqual(items.map(({ gap, discrepancy }) => [gap, discrepancy]), [
    [-40, 'sobre_informado'],
    [-39, null],
    [39, null],
    [40, 'sub_informado'],
  ]);
});
