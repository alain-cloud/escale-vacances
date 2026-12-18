import { validate } from './storage.js';
export function mergeRows(current, source) {
  const ids = new Set(source.map((x) => x.id));
  return [...current.filter((x) => !ids.has(x.id)), ...source];
}
export function previewRestore(plan, backup, key) {
  const year = key.startsWith('year:');
  const selected = (x) => (year ? x.start.slice(0, 4) === key.slice(5) : x.id === key.slice(5));
  const trips = backup.vacations.filter(selected),
    ids = new Set(trips.map((x) => x.id));
  const related = (rows) => (rows || []).filter((x) => ids.has(x.id));
  const original = plan.kit || { places: [], docs: [], journals: [] };
  const next = {
    ...plan,
    vacations: mergeRows(plan.vacations, trips),
    kit: { ...original, journals: mergeRows(original.journals, related(backup.kit?.journals)) },
    expedition37: mergeRows(plan.expedition37 || [], related(backup.expedition37)),
  };
  if (year)
    for (const k of ['events', 'exclusions']) next[k] = mergeRows(plan[k], backup[k].filter(selected));
  validate(next);
  return next;
}
export function diff(a, b) {
  const view = (p) => ({ ...p, travel: p.expedition37 || [], journal: p.kit?.journals || [] });
  a = view(a);
  b = view(b);
  return ['vacations', 'events', 'exclusions', 'family', 'travel', 'journal'].map((k) => {
    const before = new Map(a[k].map((x) => [x.id, JSON.stringify(x)])),
      after = new Set(b[k].map((x) => x.id));
    return [
      k,
      b[k].filter((x) => !before.has(x.id)).length,
      b[k].filter((x) => before.has(x.id) && before.get(x.id) !== JSON.stringify(x)).length,
      a[k].filter((x) => !after.has(x.id)).length,
    ];
  });
}
