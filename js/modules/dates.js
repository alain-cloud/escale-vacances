const DAY = 86400000;
/** Format a UTC date as YYYY-MM-DD. */
export const iso = date => date.toISOString().slice(0, 10);
/** Shift a date-only value by whole days. */
export const add = (date, days) => iso(new Date(Date.parse(date) + DAY * days));
/** Check for a real Gregorian date. */
export const valid = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && add(date, 0) === date;
/** Return weekday, Sunday = 0. */
export const weekday = date => new Date(date).getUTCDay();
/** Test whether the date falls on Saturday or Sunday. */
export const weekend = date => [0, 6].includes(weekday(date));
/** Enumerate an inclusive date range. */
export function* days(start, end) {
  for (let date = start; date <= end; date = add(date, 1)) yield date;
}
/** Find intersection of two inclusive ranges. */
export const overlaps = (a, b) => a.start <= b.end && b.start <= a.end;
/** Check date membership in an inclusive range. */
export const includes = (range, date) => range.start <= date && date <= range.end;
/** Bound dates to a single calendar year. */
export const bounds = year => ({start: year + '-01-01', end: year + '-12-31'});
/** Format dates in Paris for today's date, independent of host timezone. */
const parisClock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'});
export const today=()=>parisClock.format(new Date());
