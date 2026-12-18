import assert from 'node:assert/strict';
import {
  projection,
  changes,
  mergeRows,
  parseCalendar,
  previewImport,
  scenario,
  multi,
  familyGrid,
} from '../js/modules/smart36.js';
import { compressWorkspace, decompressWorkspace, pack, unpack } from '../js/modules/vault.js';
import { validate } from '../js/modules/storage.js';
import { account, canUse } from '../js/modules/allowance.js';
const p = { id: 'p', role: 'parent', name: 'A', color: '#112244', hours36: 7 };
const child = { ...p, id: 'kid', role: 'child', name: 'B' };
const state = {
  version: '1.0',
  year: 2027,
  zone: 'C',
  mode: 'manual',
  family: [p, child],
  events: [],
  vacations: [],
  exclusions: [],
  holidays: [],
  schoolHolidays: [],
  careRate: 40,
};
const day = '2027-01-05';
const raw = {
  ...state,
  smart36: {
    rules: [{ type: 'CP', member: 'p', year: 2027, max: 15, carry: 1, rate: 1.5, expiry: '2027-09-01' }],
    debits: [{ member: 'p', type: 'CP', day, hours: 3.5, status: 'ok' }],
  },
};
validate(raw);
assert.throws(() => validate({ ...state, smart36: { rules: [{}] } }));
assert.equal(projection(raw, p, day)[0].left, 2);
assert.equal(projection(raw, p, '2027-10-25')[0].lost, 15.5);
assert.equal(account(raw, p).credit[0], 2);
assert(!canUse(account(raw, p), 'cp', '2027-09-20'));
console.log('✓ Hourly debits, carry, monthly accrual, expiry and malformed backups');
const entry = { start: day, end: day, id: 'v', members: ['p'], type: 'cp', title: 'Leave' };
const model = { ...state, vacations: [entry] };
assert.equal(scenario(model).used, 1);
assert.equal(scenario(state).used, 0);
const grids = multi(
  [
    state,
    { ...model, year: 2028, vacations: [{ ...entry, start: '2027-12-30', end: '2028-01-03' }] },
    { ...state, year: 2029 },
  ],
  '2027-01',
  36,
);
assert.equal(grids[13].days.length, 29);
assert.equal(grids[12].days[0][1], 'leave');
console.log('✓ Independent scenario results, leap day and leave across year boundaries');
const closure = { id: 'x', member: 'kid', start: day, end: day, kind: 'closure', title: 'Closure', time: '' };
const closed = { ...state, smart36: { activities: [closure] } };
assert.equal(familyGrid(closed, day, day).rows[0].gap, true);
assert.equal(familyGrid({ ...closed, vacations: [entry] }, day, day).rows[0].common, true);
assert.equal(
  familyGrid({ ...closed, helpers: [{ start: day, end: day, name: 'C', week: [2], price: 12 }] }, day, day)
    .cost,
  12,
);
console.log('✓ School closures, common availability and paid helpers');
const csv = parseCalendar(
  'Titre;Début;Fin\n"One; Two";05/01/2027;05/01/2027\n"One; Two";05/01/2027;05/01/2027\nIgnored;31/02/2027;',
);
const rows = previewImport(csv, [], 'agenda.csv');
assert.equal(rows[0].item.title, 'One; Two');
assert.equal(rows[1].duplicate, true);
assert.equal(rows[2].invalid, true);
const ics = parseCalendar(
  'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20270105\r\nDTEND;VALUE=DATE:20270106\r\nSUMMARY:Jour\r\n née\r\nEND:VEVENT\r\nEND:VCALENDAR',
);
const item = previewImport(ics, [], 'file.ics')[0].item;
assert.equal(item.end, day);
assert.equal(item.title, 'Journée');
console.log('✓ Quoted CSV, duplicates, invalid dates, folded ICS and exclusive end dates');
const delta = changes([{ ...entry, title: 'Updated' }], [entry]);
assert.equal(mergeRows([entry], delta)[0].conflict, false);
assert.equal(mergeRows([{ ...entry, title: 'local' }], delta)[0].conflict, true);
assert.equal(mergeRows([], changes([], [entry]))[0].same, true);
const box = await pack(delta, 'pass-test-36');
assert.deepEqual(await unpack(box, 'pass-test-36'), delta);
await assert.rejects(unpack(box, 'wrong-password'));
console.log('✓ Encrypted changes, wrong passwords, deletion and concurrent edits');
const large = { data: 'éèabc'.repeat(35000) },
  compressed = await compressWorkspace(large);
assert.equal(compressed.format, 'gzip36');
assert.deepEqual(await decompressWorkspace(compressed), large);
assert.deepEqual(await decompressWorkspace(raw), raw);
console.log('✓ Compressed and previous uncompressed workspace formats');
