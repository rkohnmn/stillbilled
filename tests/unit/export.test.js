import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../../js/core/detect.js';
import { disputeListText, findingsRows, outstandingDoubleCents } from '../../js/ui/export.js';
import { tx } from './helpers.js';

const fmt = {
  money: (cents) => `$${(cents / 100).toFixed(2)}`,
  date: (iso) => iso,
};

test('findings CSV marks a partial double-charge refund as still outstanding', () => {
  const analysis = analyze([
    tx('2026-10-03', 12817, 'HOME DEPOT'),
    tx('2026-10-04', 12817, 'HOME DEPOT'),
    tx('2026-10-05', 12817, 'HOME DEPOT'),
    tx('2026-10-09', -12817, 'HOME DEPOT RETURN'),
  ]);
  assert.equal(analysis.doubles[0].refunded.status, 'partial');
  const row = findingsRows(analysis).find((r) => r[0] === 'Possible double charge');
  assert.equal(row[2], 'Partially refunded');
  assert.equal(outstandingDoubleCents(analysis.doubles[0]), 12817);
});

test('findings CSV marks a fully refunded double charge as refunded', () => {
  const analysis = analyze([
    tx('2026-10-03', 12817, 'HOME DEPOT'),
    tx('2026-10-04', 12817, 'HOME DEPOT'),
    tx('2026-10-09', -12817, 'HOME DEPOT RETURN'),
  ]);
  const row = findingsRows(analysis).find((r) => r[0] === 'Possible double charge');
  assert.equal(row[2], 'Refunded');
  assert.equal(outstandingDoubleCents(analysis.doubles[0]), 0);
});

test('dispute list text uses the outstanding extra, not the original extra', () => {
  const analysis = analyze([
    tx('2026-10-03', 12817, 'HOME DEPOT'),
    tx('2026-10-04', 12817, 'HOME DEPOT'),
    tx('2026-10-05', 12817, 'HOME DEPOT'),
    tx('2026-10-09', -12817, 'HOME DEPOT RETURN'),
  ]);
  const text = disputeListText(analysis.doubles, fmt);
  assert.match(text, /Extra: \$128\.17/);
  assert.doesNotMatch(text, /Extra: \$256\.34/);
});
