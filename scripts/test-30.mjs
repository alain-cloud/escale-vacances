import assert from 'node:assert/strict';
import { parse, windows, recap } from '../js/modules/compass.js';
const state = {
  year: 2027,
  holidays: [],
  schoolHolidays: [],
  events: [],
  exclusions: [],
  vacations: [],
  family: [
    { role: 'parent', id: 'a', cp: 12, rtt: 0 },
    { role: 'parent', id: 'b', cp: 20, rtt: 3 },
  ],
};
for (const text of [
  'Ajoute un voyage à Djerba du 10 au 24 juillet',
  'Add a trip to Djerba from July 10 to 24',
  'Agrega un viaje a Djerba del 10 al 24 de julio',
]) {
  const q = parse(text, 2027);
  assert.deepEqual([q.kind, q.place, q.start, q.end], ['create', 'Djerba', '2027-07-10', '2027-07-24']);
}
assert.equal(parse('Ajoute un voyage du 30 au 31 février', 2027).kind, 'badDate');
assert.equal(parse('Supprime tous les voyages', 2027).kind, 'help');
assert.deepEqual(parse('Compare 2026 et 2027', 2027).years, [2026, 2027]);
console.log('✓ FR, EN and ES drafts reject invalid dates and do not execute destructive commands');
const q = parse('Partir 4 jours en posant 2 jours en août', 2027);
const original = structuredClone(state);
const choices = windows(state, q, '2027-01-01');
assert(choices.length && choices.every((x) => x.cost <= 2 && x.n === 4 && x.start.startsWith('2027-08')));
assert.deepEqual(windows(state, q, '2027-09-01'), []);
assert.deepEqual(state, original);
console.log('✓ Leave suggestions respect month, date, duration and parent limits');
const trip = {
  id: 'a',
  type: 'trip',
  members: ['a', 'b'],
  travel: { destination: 'Nice' },
  start: '2027-01-01',
  end: '2027-01-03',
  budget: { transport: 200 },
  actual: 125,
};
const report = recap({
  ...state,
  vacations: [
    trip,
    { ...trip, id: 'b', budget: {}, actual: undefined },
    { ...trip, id: 'c', status: 'rejected' },
  ],
  kit: {
    journals: [
      { id: 'a', photos: ['photo'] },
      { id: 'c', photos: ['excluded'] },
    ],
  },
});
assert.equal(report.count, 3);
assert.equal(report.delta, 75);
assert.equal(report.best.n, 3);
assert.deepEqual(report.places, ['Nice']);
assert.deepEqual(report.photos, ['photo']);
assert.equal(recap(state).delta, null);
console.log('✓ Annual recap deduplicates dates and excludes rejected trips and their photos');
