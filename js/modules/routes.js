import { days, add, bounds, today, includes, valid } from './dates.js';
import { spend, canUse, round, account } from './allowance.js';
import { atHome, onDuty, onBreak } from './rhythm.js';
import { carePlan } from './care.js';
import { reschedule } from './explore.js';

export function routes(state, config, now = today()) {
  const report = carePlan(state),
    year = bounds(state.year);
  const start = now > year.start ? now : year.start;
  const children = state.family.filter((p) => p.role === 'child');
  const costs = new Map(report.rows.map((r) => [r.date, r.cost]));
  const pool = [],
    daily = config.daily;
  const calendar = [];
  const busy = [...state.exclusions, ...state.vacations.filter((v) => v.status !== 'rejected')];
  for (const date of days(start, year.end)) {
    const blocked = busy.some((v) => includes(v, date)) || children.some((c) => !atHome(c, date));
    const duty = report.parents.map((p) => onDuty(state, p, date));
    const school = children.some((c) => onBreak(state, c, date));
    calendar.push({ date, blocked, duty, school, cost: costs.get(date) ?? 0 });
  }
  for (let i = 0; i < calendar.length; i++) {
    let fees = 0,
      school = 0,
      count = 0;
    for (let j = i; j < Math.min(i + 21, calendar.length); j++) {
      const d = calendar[j];
      if (d.blocked) break;
      fees += d.cost;
      school += Number(d.school);
      count += d.duty.filter(Boolean).length;
      const n = j - i + 1;
      if (!count || n < 3) continue;
      if (
        (i && !calendar[i - 1].blocked && !calendar[i - 1].duty.some(Boolean)) ||
        (calendar[j + 1] && !calendar[j + 1].blocked && !calendar[j + 1].duty.some(Boolean))
      )
        continue;
      pool.push({
        i,
        j,
        n,
        fees: round(fees),
        school,
        count,
        price: round(n * daily),
        start: calendar[i].date,
        end: d.date,
      });
    }
  }
  function simulate(goal, rank = goal) {
    const people = report.parents.map((p) => ({ ...p, credit: [...p.credit], used: 0 }));
    const score = (w) => {
      const ratio = w.n / w.count;
      if (rank === 'yield') return ratio;
      if (rank === 'economy') return ratio * 3 + (w.fees - w.price) / Math.max(1, daily);
      if (rank === 'familyTime') return (10 * w.school) / w.n + ratio + w.fees / Math.max(1, daily);
      if (rank === 'journey') return w.n + ratio;
      return ratio * 4 + w.n / 4;
    };
    const breaks = [],
      rows = [];
    let cost = 0,
      saved = 0,
      duration = 0;
    const limit = goal === 'economy' ? Math.floor(config.maxDays * 0.6) : config.maxDays;
    for (const w of [...pool].sort((a, b) => score(b) - score(a) || a.start.localeCompare(b.start))) {
      if (breaks.some((b) => w.i <= b.j + 1 && w.j >= b.i - 1)) continue;
      if (config.cap != null && round(report.total - report.spent + cost + w.price) > config.cap) continue;
      const trial = people.map((p) => ({ ...p, credit: [...p.credit] })),
        items = [];
      let ok = true;
      for (const [k, p] of trial.entries()) {
        let last;
        for (let i = w.i; i <= w.j; i++) {
          const { date, duty } = calendar[i];
          if (!duty[k]) continue;
          const type =
            canUse(p, 'rtt', date) && p.expiry < year.end ? 'rtt' : canUse(p, 'cp', date) ? 'cp' : 'rtt';
          if (!canUse(p, type, date) || p.used >= limit || p.cp + p.rtt - 1 < config.reserve) {
            ok = false;
            break;
          }
          spend(p, type, date);
          p.used++;
          if (last?.type !== type) {
            if (last) last.end = add(date, -1);
            last = { start: last ? date : w.start, end: w.end, members: [p.id], type, status: 'requested' };
            items.push(last);
          }
        }
        if (!ok) break;
      }
      if (!ok || !items.length) continue;
      trial.forEach((p, k) => Object.assign(people[k], p));
      items[0].budget = { activities: w.price };
      rows.push(...items);
      breaks.push(w);
      duration += w.n;
      cost += w.price;
      saved += w.fees;
      if (people.every((p) => p.used >= limit || p.cp + p.rtt < 1 + config.reserve)) break;
    }
    const used = people.reduce((s, p) => s + p.used, 0);
    return {
      goal,
      rows,
      breaks,
      duration,
      cost: round(cost),
      saved: round(saved),
      net: round(report.total + cost - saved),
      used,
      people: people.map((p, i) => ({
        name: p.name,
        cp: report.parents[i].cp - p.cp,
        rtt: report.parents[i].rtt - p.rtt,
        expiry: p.expiry,
        left: p.rtt,
      })),
    };
  }
  const options = ['economy', 'familyTime', 'journey'].map((goal) => simulate(goal));
  const maximum = [
    ...['yield', 'restMax', 'familyTime', 'economy'].map((rank) => simulate('restMax', rank)),
    ...options,
  ].sort((a, b) => b.duration - a.duration || a.used - b.used || a.net - b.net)[0];
  const alternatives = maximum.breaks
    .map((w) => {
      const alt = pool
        .filter(
          (x) =>
            x.n === w.n &&
            x.count <= w.count &&
            x.fees > w.fees &&
            maximum.breaks.every((b) => b === w || x.j < b.i || x.i > b.j),
        )
        .sort((a, b) => b.fees - a.fees)[0];
      return alt ? { from: w.start, to: alt.start, saving: round(alt.fees - w.fees) } : null;
    })
    .filter(Boolean)
    .slice(0, 4);
  return {
    year: state.year,
    unknown: report.unknown,
    alternatives,
    options: [{ ...maximum, goal: 'restMax' }, ...options],
  };
}

// Preserve weekdays across years, including leap days.
export function copyPeriods(selected, target, year) {
  const first = selected.map((v) => v.start).sort()[0];
  return selected.map((v) => {
    let date = target;
    if (year) {
      date = year + v.start.slice(4);
      if (!valid(date)) date = year + '-02-28';
      const delta = (Date.parse(date) - Date.parse(v.start)) / 86400000;
      date = add(date, 3 - ((((delta + 3) % 7) + 7) % 7));
      if (!date.startsWith(String(year))) date = add(date, date < year + '-01-01' ? 7 : -7);
    } else date = add(target, (Date.parse(v.start) - Date.parse(first)) / 86400000);
    const x = reschedule(v, v.start, date);
    delete x.finance;
    delete x.actual;
    delete x.due;
    delete x.id;
    if (x.travel) {
      x.travel.bookings = [];
      x.travel.packing.forEach((p) => (p.done = false));
    }
    return { ...x, status: 'requested' };
  });
}
export function sideBySide(state, month) {
  const from = state.year + '-' + month + '-01',
    to =
      month === '12'
        ? bounds(state.year).end
        : add(state.year + '-' + String(Number(month) + 1).padStart(2, '0') + '-01', -1);
  const parents = state.family
    .filter((p) => p.role === 'parent')
    .map((p) => ({ ...p, ...account(state, p) }));
  return {
    parents,
    dates: [...days(from, to)].map((date) => [
      date,
      ...parents.map((p) =>
        !onDuty(state, p, date)
          ? 'available'
          : ({ 1: 'AM', 2: 'PM', 3: 'vacations' }[p.busy.get(date)] ?? 'atWork'),
      ),
    ]),
  };
}
