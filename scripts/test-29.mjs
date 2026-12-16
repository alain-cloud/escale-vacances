import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { routes, copyPeriods } from '../js/modules/routes.js';
import {
  estimate,
  csvRows,
  receiptTotal,
  distance,
  split,
  amounts,
  validKit,
} from '../js/modules/tripKit.js';
import { compact, expand, household } from '../js/modules/vault.js';
import { account } from '../js/modules/allowance.js';
import { overlaps, weekday } from '../js/modules/dates.js';

const state = {
  year: 2027,
  holidays: [],
  schoolHolidays: [{ start: '2027-01-01', end: '2027-01-14' }],
  family: [
    { role: 'parent', id: 'a', cp: 15, rtt: 3, expiry: { 2027: '2027-01-20' } },
    { role: 'parent', id: 'b', cp: 15, rtt: 5 },
    { role: 'child', id: 'c' },
  ],
  exclusions: [{ start: '2027-01-20', end: '2027-01-25' }],
  events: [],
  vacations: [],
  careRate: 40,
};
const cfg = { maxDays: 12, cap: 900, reserve: 2, daily: 35 };
const original = structuredClone(state);
const { options } = routes(state, cfg, '2027-01-01');
assert.equal(options.length, 4);
assert.deepEqual(state, original);
for (const p of options) {
  assert(p.used > 0 && p.duration <= options[0].duration);
  assert(p.cost <= cfg.cap);
  assert(p.breaks.every((w) => !overlaps(w, state.exclusions[0])));
  let charged = 0;
  for (const parent of state.family.slice(0, 2)) {
    const a = account({ ...state, vacations: p.rows }, parent);
    assert(!a.late && a.cp + a.rtt >= cfg.reserve && a.usedCP + a.usedRTT <= cfg.maxDays);
    charged += a.usedCP + a.usedRTT;
  }
  assert.equal(p.used, charged);
}
assert(options.some((p) => p.saved > 0));
assert(routes(state, cfg, '2028-01-01').options.every((p) => !p.used));
console.log('✓ Four strategies respect leave, expiry, blocked dates and annual cost');
const item = {
  start: '2028-02-29',
  end: '2028-03-03',
  actual: 10,
  travel: { packing: [], stops: [{ when: '2028-03-01' }], bookings: [{ when: '2028-03-01' }] },
};
const [v] = copyPeriods([item], null, 2029);
assert.equal(weekday(v.start), weekday(item.start));
assert.equal(v.travel.bookings.length, 0);
assert(!('actual' in v));
assert.equal(Date.parse(v.travel.stops[0].when) - Date.parse(v.start), 86400000);
console.log('✓ Leap-day duplication preserves weekdays and moves itinerary stops');
const ledger = csvRows('payer;label;amount\nA;"Train; return";33,90\nB;Coffee;2');
assert.equal(split(ledger, ['A', 'B']).transfers[0].amount, 15.95);
assert.throws(() => csvRows('A,Hotel,-20'));
assert.equal(receiptTotal('Subtotal 20.00\nTOTAL 31,45\nVISA 1234'), 31.45);
assert.equal(distance([0, 0, 0, 1]), 111);
assert.equal(
  estimate({
    ...Object.fromEntries(amounts.map((k) => [k, 0])),
    distance: 100,
    litres29: 6,
    gas29: 2,
    tolls: 4,
    parking: 5,
  }).total,
  21,
);
assert(!validKit({ places: [], docs: [{}], journals: [] }));
console.log('✓ Budget, distance, cost splitting, CSV validation and receipt totals');
const home = household('A', state);
home.copies = [
  { date: 3, plan: { ...state, year: 2026 } },
  { date: 2, plan: { ...state, year: 2025, headline: 'Older' } },
];
const raw = { format: 1, active: 0, homes: [home] },
  delta = compact(raw);
assert.deepEqual(expand(delta), raw);
assert.deepEqual(expand(raw), raw);
assert(JSON.stringify(delta).length < JSON.stringify(raw).length);
assert.throws(() => expand({ format: 99 }));
console.log('✓ Incremental snapshots restore earlier plans and accept v2.6 data');
const app = await readFile('js/app.js', 'utf8'),
  readme = await readFile('README.md', 'utf8');
const release = app.match(
  /https:\/\/github.com\/alain-cloud\/escale-vacances\/releases\/download\/v[\d.]+\//,
)[0];
for (const name of ['Escale-Android.apk', 'Escale-iOS-Simulator-arm64.zip']) {
  assert(readme.includes(release + name) && app.includes(name));
  if (process.env.CHECK_RELEASE_LINKS === '1')
    assert((await fetch(release + name, { method: 'HEAD' })).ok, name);
}
console.log('✓ Native download links agree with the documentation');
