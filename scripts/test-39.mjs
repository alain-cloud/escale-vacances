import assert from 'node:assert/strict';
import { normalize, estimate, shift } from '../js/modules/advisor39.js';
import { parse } from '../js/modules/compass.js';
import {
  empty,
  charge,
  improve,
  reorder,
  lengthKm,
  checklist,
  validTrips,
} from '../js/modules/expedition.js';
import { previewRestore, diff } from '../js/modules/restore38.js';
import { validate } from '../js/modules/storage.js';
import { remote } from '../js/modules/network39.js';
const route = [0, 5, 1, 7].map((lon, i) => ({
  name: String(lon),
  lat: 10,
  lon,
  date: '2027-01-0' + (1 + i),
  time: '09:00',
}));
const trip = { ...empty('t'), stages: route };
const v = { id: 't', type: 'trip', members: ['p'], title: 'Nice', start: '2027-01-01', end: '2027-01-04' };
const plan = {
  version: '1.0',
  year: 2027,
  zone: 'C',
  mode: 'manual',
  family: [{ id: 'p', role: 'parent', name: 'A', color: '#112244' }],
  events: [],
  vacations: [v],
  exclusions: [],
  holidays: [],
  schoolHolidays: [],
  careRate: 40,
  expedition37: [trip],
};
validate(plan);
assert(lengthKm(improve(route)) < lengthKm(route));
assert.equal(reorder(route, 1, 2)[1].date, route[1].date);
assert.equal(reorder(route, 1, 2)[1].name, '1');
assert.deepEqual(
  checklist(v.start, trip).map((x) => x.n),
  [90, 60, 30, 15, 7, 2, 1],
);
assert.equal(checklist(v.start, trip)[6].date, '2026-12-31');
assert.equal(charge(123.45, 0.95, 2), 119.62);
assert(!validTrips([{ ...trip, notes: [{ ...route[0], lat: 91 }] }]));
assert.throws(() => validate({ ...plan, chat39: [{}] }));
console.log('✓ Route improvement, fixed times, departure timeline, fees and input validation');
const copy = { ...plan, vacations: [{ ...v, title: 'A' }], events: [{ ...v, id: 'event' }] };
const result = previewRestore(plan, copy, 'trip:t');
assert.equal(result.events.length, 0);
assert.equal(result.vacations[0].title, 'A');
assert.equal(plan.vacations[0].title, 'Nice');
assert.equal(previewRestore(plan, copy, 'year:2027').events.length, 1);
assert.equal(diff(plan, result)[0][2], 1);
assert.throws(() => previewRestore({ ...plan, family: [] }, copy, 'trip:t'));
globalThis.localStorage = { getItem: () => '1' };
let requests = 0;
globalThis.fetch = async () => requests++;
await assert.rejects(remote('https://example.org'), /offline/);
assert.equal(requests, 0);
console.log('✓ Selective recovery, member mismatch and external request blocking');
for (const example of [
  'Trouve-moi deux semaines de vacances en août avec seulement huit jours de congés',
  'Two weeks in August using only eight days',
  'Dos semanas en agosto con solo ocho días',
]) {
  const q = parse(normalize(example), 2027);
  assert.deepEqual([q.kind, q.duration, q.month, q.limit], ['window', 14, '08', 8]);
}
assert.deepEqual(await estimate([12, 40], 3, false), [36, 120]);
assert.equal(shift(plan, v, 3).item.start, '2027-01-04');
assert.equal(v.start, '2027-01-01');
console.log('✓ Multilingual duration and leave cap, destination estimates and shift preview');
