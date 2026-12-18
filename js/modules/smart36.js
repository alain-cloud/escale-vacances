import { add, days, includes, valid, weekday } from './dates.js';
import { account, units, round } from './allowance.js';
import { onDuty, onBreak, atHome, provider, breaks } from './rhythm.js';
import { occurrences } from './optimizer.js';
import { summary } from './annual.js';
import { audit } from './planner33.js';

export const buckets = ['CP', 'RTT', 'REC', 'CET'];
export function projection(plan, p, date) {
  const a = account(plan, p),
    year = plan.year,
    month = Number(date.slice(5, 7)),
    hours = p.hours36 || 7;
  return buckets.map((type, i) => {
    const rule = plan.smart36?.rules?.find((r) => r.member === p.id && r.type === type && r.year === year);
    const max = rule?.max ?? [p.cp ?? 25, p.rtt ?? 10, 0, 0][i],
      rate = rule ? rule.rate : i === 0 ? p.accrual : null;
    const expiry = rule?.expiry || (i === 1 ? a.expiry : year + '-12-31');
    const carry = rule?.carry ?? (i === 0 ? (p.carry?.[year] ?? 0) : 0);
    const earned = round(carry + (rate == null ? max : Math.min(month * rate, max)));
    const dates = i < 2 ? [...a.mask[type.toLowerCase()]].map(([day, m]) => [day, units(m)]) : [];
    for (const x of plan.smart36?.debits ?? [])
      if (x.member === p.id && x.type === type && +x.day.slice(0, 4) === year)
        dates.push([x.day, x.hours / hours]);
    const used = round(dates.reduce((n, [d, u]) => n + (d <= date ? u : 0), 0));
    return {
      type,
      max,
      rate,
      expiry,
      carry,
      earned,
      used,
      late: dates.some(([d]) => d > expiry),
      left: date > expiry ? Math.min(0, round(earned - used)) : round(earned - used),
      lost: date > expiry ? Math.max(0, round(earned - used)) : 0,
    };
  });
}
export function familyGrid(plan, start, end) {
  const parents = plan.family.filter((p) => p.role === 'parent'),
    accounts = parents.map((p) => account(plan, p)),
    counts = parents.map(() => 0);
  const children = plan.family.filter((p) => p.role === 'child');
  const rows = [];
  let avoid = 0,
    cost = 0;
  for (const day of days(start, end)) {
    const acts = plan.smart36?.activities?.filter((x) => day >= x.start && day <= x.end) || [];
    const breaks = children.map((p) =>
      !atHome(p, day)
        ? 'away'
        : p.schooled === false ||
            onBreak(plan, p, day) ||
            acts.some((a) => a.kind === 'closure' && (!a.member || a.member === p.id)) ||
            [0, 6].includes(weekday(day)) ||
            plan.holidays.some((x) => x.date === day)
          ? 'break'
          : 'school',
    );
    const masks = parents.map((p, i) => (!onDuty(plan, p, day) ? 3 : accounts[i].busy.get(day) || 0));
    const helper = provider(plan, day),
      need = breaks.includes('break'),
      open = masks.reduce((a, b) => a | b, 0),
      gap = need && open !== 3 && !helper;
    const free = parents.map((_, i) => i).filter((i) => masks[i] === 3);
    let owner = '';
    if (need && free.length) {
      const i = free.sort((a, b) => counts[a] - counts[b])[0];
      counts[i]++;
      owner = parents[i].name;
      if (parents.every((p) => onDuty(plan, p, day))) avoid += helper?.price ?? plan.careRate ?? 0;
    } else if (need && open !== 3) {
      owner = helper?.name ?? '';
      cost += helper?.price ?? plan.careRate ?? 0;
    } else if (need)
      owner = parents
        .filter((_, i) => masks[i])
        .map((p) => p.name)
        .join(' + ');
    rows.push({
      day,
      acts,
      masks,
      breaks,
      owner,
      gap,
      common: masks.every((m) => m === 3) && breaks.every((b) => b === 'break'),
    });
  }
  return {
    rows,
    counts,
    partial: !!plan.schoolPending || children.some((p) => p.schooled !== false && !breaks(plan, p).length),
    avoid: round(avoid),
    cost: round(cost),
  };
}
export function scenario(plan) {
  const s = summary(plan),
    review = audit(plan),
    dates = new Set();
  for (const x of s.entries)
    if (['trip', 'cp', 'rtt'].includes(x.type))
      for (const d of days(x.start, x.end)) if (d.startsWith(String(plan.year))) dates.add(d);
  return {
    used: s.parents.reduce((n, p) => n + p.usedCP + p.usedRTT, 0),
    rest: dates.size,
    budget: s.forecast,
    score: review.score,
    alerts: review.alerts.length,
    gaps: s.gaps.length,
    remaining: s.parents.map((p) => p.cp + p.rtt),
  };
}
export function multi(plans, start, count) {
  return Array.from({ length: count }, (_, i) => {
    const first = new Date(Date.UTC(+start.slice(0, 4), +start.slice(5, 7) - 1 + i, 1)),
      key = first.toISOString().slice(0, 7);
    const p = plans.find((x) => x.year === first.getUTCFullYear());
    first.setUTCMonth(first.getUTCMonth() + 1);
    const events = occurrences(p.events, {
      start: key + '-01',
      end: add(first.toISOString().slice(0, 10), -1),
    });
    return {
      key,
      partial: p.schoolPending || !p.schoolHolidays.length,
      days: [...days(key + '-01', add(first.toISOString().slice(0, 10), -1))].map((d) => {
        const names = [
          ...p.vacations.filter((x) => x.status !== 'rejected' && includes(x, d)).map((x) => x.title),
          ...events.filter((x) => includes(x, d)).map((x) => x.title),
        ];
        const holiday = p.holidays.find((x) => x.date === d),
          school = p.schoolHolidays.find((x) => includes(x, d));
        return [
          d,
          names.length
            ? 'leave'
            : holiday
              ? 'holiday'
              : school
                ? 'school'
                : [0, 6].includes(weekday(d))
                  ? 'weekend'
                  : '',
          [...names, holiday?.name, school?.name].filter(Boolean).join(' · '),
        ];
      }),
    };
  });
}
const dateOf = (value) => {
  let s = String(value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) s = s.slice(0, 10);
  if (/^\d{8}(T|$)/.test(s)) s = s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8);
  if (/^\d\d?[./-]\d\d?[./-]\d{4}$/.test(s))
    s = s
      .split(/[./-]/)
      .reverse()
      .map((v) => v.padStart(2, '0'))
      .join('-');
  return valid(s) ? s : '';
};
export function parseCalendar(text) {
  if (text.length > 2000000) throw Error('size');
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (/^BEGIN:VCALENDAR/im.test(text)) {
    const records = [];
    for (const m of text.replace(/\n[ \t]/g, '').matchAll(/^BEGIN:VEVENT\n([\s\S]*?)^END:VEVENT/gim)) {
      const lines = m[1].split('\n'),
        get = (k) =>
          lines.find((x) => new RegExp('^' + k + '[;:]', 'i').test(x))?.replace(/^[^:]*:/, '') || '';
      const s = get('DTSTART'),
        end = get('DTEND'),
        last = dateOf(end);
      records.push([
        get('SUMMARY')
          .replace(/\\([,;\\])/g, '$1')
          .replace(/\\n/gi, ' '),
        dateOf(s),
        last && (/^\d{8}$/.test(end) || /T000000Z?$/.test(end))
          ? add(last, -1)
          : end && !last
            ? 'invalid'
            : last,
        get('UID'),
      ]);
    }
    return { ics: true, records, map: [0, 1, 2], headers: ['SUMMARY', 'DTSTART', 'DTEND'] };
  }
  const first = text.split('\n')[0],
    sep = [';', ',', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  let quoted = false,
    row = [],
    field = '';
  const records = [];
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? '\n';
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === sep || c === '\n')) {
      row.push(field.trim());
      field = '';
      if (c === '\n') {
        if (row.some(Boolean)) records.push(row);
        row = [];
      }
    } else field += c;
  }
  if (quoted || !records.length) throw Error('csv');
  const headers = records.shift(),
    map = [
      /subject|summary|title|titre|nom|objet|asunto|name|título/i,
      /start|début|debut|inicio|^date$|fecha/i,
      /end|fin|hasta/i,
    ].map((re) => headers.findIndex((h) => re.test(h)));
  return { records, headers, map };
}
export function previewImport(parsed, existing, source) {
  const [a, b, c] = parsed.map,
    seen = new Set(existing.map((x) => signature(x)));
  return parsed.records.map((r) => {
    const title = r[a]?.trim(),
      start = dateOf(r[b]),
      end = r[c] ? dateOf(r[c]) : start;
    const item = { title, start, end, origin36: source };
    const invalid =
      !title || !start || !end || start > end || Date.parse(end) - Date.parse(start) > 366 * 864e5;
    const duplicate = seen.has(signature(item));
    seen.add(signature(item));
    return { item, invalid, duplicate };
  });
}
const signature = (x) => JSON.stringify([x.title?.trim().toLowerCase(), x.start, x.end]);
export const publicEvents = (events) =>
  events.map(({ id, start, end, title, repeat }) => ({ id, start, end, title, repeat: repeat || 'none' }));
export function changes(events, base = []) {
  const current = new Map(publicEvents(events).map((x) => [x.id, x])),
    prior = new Map(publicEvents(base).map((x) => [x.id, x]));
  return [...new Set([...current.keys(), ...prior.keys()])]
    .map((id) => ({ id, before: prior.get(id) || null, after: current.get(id) || null }))
    .filter((x) => JSON.stringify(x.before) !== JSON.stringify(x.after));
}
export function mergeRows(events, delta) {
  const rows = new Map(publicEvents(events).map((x) => [x.id, x]));
  return delta.map((x) => {
    const local = rows.get(x.id) || null,
      eq = (y) => JSON.stringify(y) === JSON.stringify(local);
    return {
      ...x,
      local,
      conflict: !eq(x.before) && !eq(x.after),
      same: eq(x.after) || (!local && x.after && events.some((e) => signature(e) === signature(x.after))),
    };
  });
}
export const jobs = { familyGrid, scenario, multi, parseCalendar };
