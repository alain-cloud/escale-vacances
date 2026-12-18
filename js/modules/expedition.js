import { distance, validImage } from './tripKit.js';
import { valid, add } from './dates.js';
export const milestones = [90, 60, 30, 15, 7, 2, 1];
export const empty = (id) => ({
  id,
  stages: [],
  notes: [],
  done: [],
  litres: 6,
  price: 1.8,
  toll: 0,
  cash: 0,
  fee: 0,
});
const number = (x) => Number.isFinite(x) && x >= 0 && x <= 1e9;
const point = (p) =>
  valid(p.date) &&
  typeof p.name === 'string' &&
  p.name.length <= 500 &&
  Number.isFinite(p.lat) &&
  Math.abs(p.lat) <= 90 &&
  Number.isFinite(p.lon) &&
  Math.abs(p.lon) <= 180;
export const validTrips = (xs) =>
  Array.isArray(xs) &&
  xs.every(
    (x) =>
      typeof x?.id === 'string' &&
      ['litres', 'price', 'toll', 'cash', 'fee'].every((k) => number(x[k])) &&
      (x.docs === undefined ||
        (Array.isArray(x.docs) && x.docs.every((d) => typeof d === 'string' && d.length <= 32))) &&
      Array.isArray(x.done) &&
      x.done.every((n) => milestones.includes(n)) &&
      Array.isArray(x.stages) &&
      x.stages.length <= 200 &&
      x.stages.every((p) => point(p) && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(p.time)) &&
      Array.isArray(x.notes) &&
      x.notes.every((p) => point(p) && (!p.photo || validImage(p.photo))),
  );
export const km = (a, b) => distance([a.lat, a.lon, b.lat, b.lon]);
export const lengthKm = (xs) => xs.reduce((s, p, i) => (i ? s + km(xs[i - 1], p) : 0), 0);
export function reorder(xs, from, to) {
  const copy = xs.slice();
  copy.splice(to, 0, copy.splice(from, 1)[0]);
  return slots(xs, copy);
}
function slots(xs, order) {
  return order.map((x, i) => ({ ...x, date: xs[i].date, time: xs[i].time }));
}
// Bounded 2-opt, preserving both endpoints and the timetable.
export function improve(xs) {
  const a = xs.slice();
  for (let n = 0; n < 12; n++) {
    let changed = false;
    for (let i = 1; i < a.length - 2; i++)
      for (let j = i + 1; j < a.length - 1; j++) {
        if (km(a[i - 1], a[i]) + km(a[j], a[j + 1]) > km(a[i - 1], a[j]) + km(a[i], a[j + 1])) {
          a.splice(i, j - i + 1, ...a.slice(i, j + 1).reverse());
          changed = true;
        }
      }
    if (!changed) break;
  }
  return slots(xs, a);
}
export function checklist(start, x) {
  return milestones.map((n) => ({ n, date: add(start, -n), done: x.done.includes(n) }));
}
export const charge = (amount, rate, fee) => Math.round(amount * rate * (100 + fee)) / 100;
export const total = (rows) => rows.reduce((s, r) => s + r.amount, 0);
