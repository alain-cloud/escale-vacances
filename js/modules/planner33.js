import { add, today, days, includes } from './dates.js';
import { summary, planned, activeLeave } from './annual.js';
import { account, clashes, round } from './allowance.js';
import { carePlan } from './care.js';
import { windows } from './compass.js';
import { onDuty } from './rhythm.js';
import { totals, categories } from './finance.js';
import { distance } from './tripKit.js';

export const lengthOf = (start, end) => 1 + (Date.parse(end) - Date.parse(start)) / 86400000;
export function audit(plan, now = today()) {
  const { entries, parents, gaps, efficiency } = summary(plan);
  const care = carePlan(plan);
  const alerts = [],
    moves = [];
  for (const p of parents) {
    if (p.credit.some((x) => x < 0) || p.rtt < 0 || p.late) alerts.push(['negative', p.name]);
    if (p.rtt > 0 && p.expiry >= now && p.expiry <= add(now, 90))
      alerts.push(['expires', p.name + ' · ' + p.rtt + ' RTT · ' + p.expiry]);
    if (p.cp > 0 && now >= plan.year + '-10-01' && now <= plan.year + '-12-31')
      alerts.push(['unused', p.name + ' · ' + p.cp + ' CP']);
  }
  const seen = new Set();
  for (const v of entries) {
    if (clashes(plan, v).length) alerts.push(['collision', v.title]);
    for (const b of v.travel?.bookings ?? []) {
      const key = b.reference?.trim().toLowerCase();
      if (key && seen.has(key)) alerts.push(['duplicate', v.title + ' · ' + b.description]);
      if (key) seen.add(key);
      if (!key && b.when >= now && b.when <= add(now, 14))
        alerts.push(['reference', v.title + ' · ' + b.when]);
    }
    if (v.due && v.due < now && totals(v).remaining > 0) alerts.push(['due', v.title + ' · ' + v.due]);
    if (
      moves.length >= 5 ||
      !activeLeave(v) ||
      v.start < now ||
      v.travel?.bookings?.length ||
      v.travel?.stops?.length ||
      v.status === 'approved' ||
      (v.slot && v.slot !== 'full') ||
      v.start.slice(0, 4) !== String(plan.year) ||
      v.end.slice(0, 4) !== String(plan.year)
    )
      continue;
    const members = parents.filter((p) => v.members.includes(p.id));
    if (!members.length) continue;
    const rest = (a, b) => {
      const free = (d) =>
        d.startsWith(plan.year + '-') &&
        !plan.exclusions.some((x) => includes(x, d)) &&
        members.every((p) => !onDuty(plan, p, d));
      let n = lengthOf(a, b);
      for (let d = add(a, -1); free(d); d = add(d, -1)) n++;
      for (let d = add(b, 1); free(d); d = add(d, 1)) n++;
      return n;
    };
    const before = rest(v.start, v.end);
    let best;
    for (const step of [-1, 1, -2, 2, -3, 3]) {
      const start = add(v.start, step),
        end = add(v.end, step),
        after = rest(start, end);
      if (
        start < now ||
        start < plan.year + '-01-01' ||
        end > plan.year + '-12-31' ||
        after <= (best?.after ?? before) ||
        clashes(plan, { ...v, start, end }).length
      )
        continue;
      const shifted = {
        ...plan,
        vacations: plan.vacations.map((x) => (x.id === v.id ? { ...x, start, end } : x)),
      };
      if (
        members.every((p) => {
          const a = account(shifted, p);
          return (
            a.usedCP + a.usedRTT <= p.usedCP + p.usedRTT &&
            a.rtt >= 0 &&
            !a.late &&
            a.credit.every((c) => c >= 0)
          );
        })
      )
        best = { id: v.id, title: v.title, old: v.start, start, end, before, after };
    }
    if (best) moves.push(best);
  }
  const parts = [
    efficiency == null ? null : Math.min(100, Math.round(50 * efficiency)),
    care.metrics.careCover,
    care.metrics.balanceIndex,
    care.metrics.budgetFit,
  ];
  const used = parts.filter((n) => n != null);
  return {
    parts,
    score: used.length ? Math.round(used.reduce((a, b) => a + b) / used.length) : null,
    alerts,
    moves,
    gaps: gaps.filter((d) => d >= now),
    unknown: care.unknown,
    parents: parents.map((p, i) => ({
      name: p.name,
      used: p.usedCP + p.usedRTT,
      care: care.rows.filter((r) => r.status[i].free === 3).length,
    })),
  };
}

export function rank(plan, config, now = today()) {
  const habits = new Array(12).fill(0);
  if (config.learn) for (const v of plan.vacations.filter(activeLeave)) habits[+v.start.slice(5, 7) - 1]++;
  const care = carePlan(plan);
  const prices = new Map(care.rows.map((r) => [r.date, r.cost]));
  const score = (r) => {
    const saved = [...days(r.start, r.end)].reduce((s, d) => s + (prices.get(d) || 0), 0);
    const expense = round(r.n * config.daily - saved);
    const memory = habits[+r.start.slice(5, 7) - 1] / Math.max(...habits, 1);
    const value =
      config.goal === 'family'
        ? r.school * 2 + r.n - r.cost
        : config.goal === 'economy'
          ? -expense - r.cost * config.daily * 0.1
          : r.n / (1 + r.cost);
    return { ...r, saved: round(saved), expense, score: value + memory * 0.25 };
  };
  return windows(
    plan,
    { duration: config.duration, limit: config.limit, family: config.goal === 'family', month: config.month },
    now,
    score,
  );
}

export function wallet(plan, now = today()) {
  const rows = plan.vacations
    .filter(
      (v) => v.status !== 'rejected' && (v.type === 'trip' || v.budget || v.finance || v.actual != null),
    )
    .map((v) => {
      const journal = plan.kit?.journals.find((j) => j.id === v.id);
      const spent = round(
        journal?.ledger.length
          ? journal.ledger.reduce((s, x) => s + x.amount, 0)
          : (v.actual ?? totals(v).paid),
      );
      const cap = v.finance?.limit ?? planned(v),
        duration = lengthOf(v.start, v.end);
      const remaining = Math.max(0, lengthOf(now < v.start ? v.start : now, v.end));
      const elapsed = Math.max(1, duration - remaining + 1);
      return {
        v,
        ledger: journal?.ledger ?? [],
        destination: v.travel?.destination || v.title,
        duration,
        spent,
        cap,
        remaining,
        daily: remaining ? round(Math.max(0, cap - spent) / remaining) : 0,
        warning:
          cap > 0 && (spent > cap || (now >= v.start && remaining > 0 && (spent * duration) / elapsed > cap)),
      };
    });
  const history = rows.filter((x) => x.v.end < now && x.spent > 0 && x.v.type === 'trip');
  for (const row of rows) {
    const pool = history.filter((x) => x.v.end < row.v.start),
      matched = pool.filter((x) => x.destination.toLowerCase() === row.destination.toLowerCase());
    const sample = matched.length ? matched : pool;
    row.sample = sample.length;
    row.prediction = sample.length
      ? round(
          (row.duration * sample.reduce((s, x) => s + x.spent, 0)) /
            sample.reduce((s, x) => s + x.duration, 0),
        )
      : null;
  }
  return rows;
}

export function compare(place, origin, c) {
  const km = distance([origin.lat, origin.lon, place.lat, place.lon]) * 2;
  const route = c.km || Math.round(km * c.detour);
  const fuel = round((route * c.litres) / 100);
  const cost = round(
    place.daily * c.people * c.days + (c.mode === 'car' ? fuel * c.price + c.extras : c.fare * c.people),
  );
  const time = (tz) => {
    const d = new Date(c.date + 'T12:00Z');
    const v = Object.fromEntries(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(d)
        .map((x) => [x.type, x.value]),
    );
    return Date.UTC(+v.year, +v.month - 1, +v.day, +v.hour, +v.minute);
  };
  const month = Number(c.date.slice(5, 7)) - 1;
  return {
    km,
    route,
    fuel,
    cost,
    hours: (time(place.tz) - time(origin.tz)) / 36e5,
    temp: place.temp[month],
    rain: place.rain[month],
    co2: [
      round((route * c.car) / 1000),
      round((route * c.people * c.train) / 1000),
      round((km * c.people * c.plane) / 1000),
    ],
  };
}

export function voucherBalance(v) {
  return (Math.round(v.value * 100) - v.uses.reduce((s, u) => s + Math.round(u.amount * 100), 0)) / 100;
}
export function annualRows(rows) {
  const groups = new Map();
  for (const x of rows) {
    const y = x.v.start.slice(0, 4);
    if (!groups.has(y))
      groups.set(y, { spent: 0, cap: 0, places: new Map(), categories: new Map(), records: new Map() });
    const group = groups.get(y);
    group.spent += x.spent;
    group.cap += x.cap;
    group.places.set(x.destination, (group.places.get(x.destination) || 0) + x.spent);
    for (const r of x.ledger) {
      const k = categories.includes(r.category) ? r.category : 'otherCost';
      group.records.set(k, (group.records.get(k) || 0) + r.amount);
    }
    for (const [key, n] of Object.entries(x.v.budget ?? {})) {
      const k = categories.includes(key) ? key : 'otherCost';
      group.categories.set(k, (group.categories.get(k) || 0) + n);
    }
  }
  return [...groups].sort(([a], [b]) => b.localeCompare(a));
}
