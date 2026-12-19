import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { applyToPlan } from './aplicar.mjs';
import { compareWalkthroughs } from './comparar.mjs';
import { tomorrowRisks } from './manana.mjs';

const data = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));

function project({ id, item_id, status, reasons }) {
  return { id, item_id, status, reasons: reasons.map(({ type }) => type) };
}

test('matches the four reference risk cards and includes both additional scheduled items', () => {
  const obra = data('obra');
  const changes = compareWalkthroughs(data('fixtures/front_states.r1'), data('fixtures/front_states.r2'));
  const plan_update = applyToPlan({ obra, changes });
  const cards = tomorrowRisks({ obra, changes, plan_update });

  assert.deepEqual(cards.map(project), [
    ...data('fixtures/manana').map(project),
    { id: 'M5', item_id: 'P03', status: 'listo', reasons: [] },
    { id: 'M6', item_id: 'P04', status: 'listo', reasons: [] },
  ]);
  assert.deepEqual(cards[0].reasons[0].refs, ['P03', 'P04', 'P05', 'P07']);
  assert.ok(cards[0].ready.some(({ change_id }) => change_id === 'C02'));
  assert.equal(cards[2].commitment_id, 'K05');
});

test('includes a commitment outside its item window and groups follow-ups per recipient', () => {
  const item = {
    id: 'P1', front_id: 'F1', name: 'Pintura', start: '2026-12-23', end: '2026-12-24',
    responsible_id: 'A1', depends_on: [],
  };
  const obra = {
    tomorrow: '2026-12-22', fronts: [], items: [item],
    commitments: [{ id: 'K1', item_id: 'P1', date: '2026-12-22' }],
    constraints: [
      { id: 'R1', item_id: 'P1', owner_id: 'A1', status: 'pendiente', description: 'Falta pintura' },
      { id: 'R2', item_id: 'P1', owner_id: 'A1', status: 'pendiente', description: 'Faltan brochas' },
    ],
  };
  const [card] = tomorrowRisks({ obra, changes: [], plan_update: { items: [], constraints: [] } });
  assert.equal(card.commitment_id, 'K1');
  assert.deepEqual(card.reasons.map(({ refs }) => refs), [['R1'], ['R2']]);
  assert.equal(card.follow.length, 1);
  assert.match(card.follow[0].text, /Falta pintura.*Faltan brochas/);
});
