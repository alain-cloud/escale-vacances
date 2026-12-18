import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { audit, rank, wallet, annualRows, compare, voucherBalance } from '../js/modules/planner33.js';
import { followUp, parse } from '../js/modules/compass.js';
import { settle } from '../js/modules/finance.js';
import { receiptDetails } from '../js/modules/tripKit.js';
import { validate } from '../js/modules/storage.js';
const state = {
  version: '1.0',
  year: 2027,
  zone: 'C',
  mode: 'manual',
  family: [{ id: 'p', name: 'A', role: 'parent', cp: 20, rtt: 3 }],
  vacations: [],
  events: [],
  exclusions: [],
  holidays: [],
  schoolHolidays: [],
};
const initial = parse('7 jours en août avec seulement 4 CP', 2027);
for (const query of ['Et en septembre ?', 'And in September?', '¿Y en septiembre?']) {
  const q = followUp(query, 2027, initial);
  assert.deepEqual([q.kind, q.month, q.duration, q.limit], ['window', '09', 7, 4]);
}
assert.equal(followUp('delete everything', 2027, initial).kind, 'help');
assert.equal(followUp('Et avec 2 jours ?', 2027, initial).limit, 2);
console.log('✓ Follow-ups retain date constraints and never infer edits');
const trip = { id: 'a', title: 'Nice', type: 'trip', members: ['p'], start: '2027-01-06', end: '2027-01-06' };
const report = audit({ ...state, vacations: [trip] }, '2027-01-01');
assert.equal(report.moves[0].after, 3);
assert.equal(report.score, 50);
assert(
  audit({ ...state, vacations: [trip, { ...trip, id: 'b' }] }, '2027-01-01').alerts.some(
    ([k]) => k === 'collision',
  ),
);
for (const goal of ['family', 'rest', 'economy']) {
  const result = rank(state, { month: '05', duration: 4, limit: 2, goal, daily: 60 }, '2027-01-01');
  assert(
    result.length > 0 &&
      result.every((x) => x.cost <= 2 && x.expense === 240 && x.start.startsWith('2027-05')),
  );
}
console.log('✓ Leave shifts, score, conflicts and three optimization strategies');
const places = JSON.parse(await readFile('data/destinations.json', 'utf8'));
assert.equal(places.length, 20);
assert(places.every((p) => p.temp.length === 12 && p.rain.length === 12 && p.rain.every((n) => n >= 0)));
const result = compare(
  places.find((x) => x.name === 'Tokyo'),
  places[0],
  {
    date: '2027-01-01',
    detour: 1.2,
    litres: 5,
    price: 2,
    extras: 0,
    car: 200,
    train: 3,
    plane: 220,
    mode: 'car',
    km: 400,
    days: 2,
    people: 2,
  },
);
assert.equal(result.hours, 8);
assert.equal(result.fuel, 20);
assert.equal(result.cost, 480);
assert.equal(result.co2[0], 80);
console.log('✓ Climate series, time zones, transport and emissions');
const plan = {
  ...state,
  vacations: [
    { ...trip, actual: 55 },
    { ...trip, id: 'b', start: '2027-07-14', end: '2027-07-16', budget: { meals: 100 } },
  ],
  kit: { journals: [{ id: 'b', ledger: [{ amount: 60, category: 'meals' }] }] },
};
const rows = wallet(plan, '2027-07-14');
assert.equal(rows[1].prediction, 165);
assert.equal(rows[1].daily, 13.33);
assert(rows[1].warning);
assert.equal(annualRows(rows)[0][1].records.get('meals'), 60);
assert.equal(voucherBalance({ value: 0.3, uses: [{ amount: 0.1 }, { amount: 0.2 }] }), 0);
assert.throws(() => validate({ ...state, studio33: { goal: -100 } }), /settings/);
assert.deepEqual(receiptDetails('Hotel Escale\n23/01/2027\nTOTAL 1 234,56 EUR'), {
  merchant: 'Hotel Escale',
  date: '2027-01-23',
  code: 'EUR',
  amount: 1234.56,
});
console.log('✓ History forecast, daily budget, voucher cents and receipt extraction');
const group = [16, 14, 6, 4].map((paid, i) => ({ name: String(i), paid, deposit: 0, shares: 1 }));
assert.equal(settle(group).transfers.length, 2);
console.log('✓ Minimum settlement beats input-order greedy transfers');
