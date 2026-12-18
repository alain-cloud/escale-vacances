import { summary, planned, activeLeave } from './annual.js';
import { carePlan } from './care.js';
import { valid, bounds, days, includes, today } from './dates.js';
import { onDuty, atHome, onBreak } from './rhythm.js';
import { canUse, spend, units, slot, round } from './allowance.js';

const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const months = new Map();
for (const lang of ['fr', 'en', 'es'])
  for (let m = 1; m <= 12; m++) {
    months.set(
      plain(new Date(2027, m - 1, 1).toLocaleString(lang, { month: 'long' })),
      String(m).padStart(2, '0'),
    );
  }
export function parse(text, current) {
  const s = plain(text.trim()),
    words = s.match(/[a-z]+/g) ?? [];
  const years = [...new Set((s.match(/\b(?:19|20|21)\d{2}\b/g) ?? []).map(Number))];
  const year = years[0] ?? current,
    month = months.get(words.find((w) => months.has(w)));
  const result = { year, month, years, family: /famill|family|familia/.test(s) };
  if (/\b(ajoute[rz]?|cree[rz]?|add|create|planifie[rz]?|anade|agrega|crear)\b/.test(s)) {
    const iso = s.match(/\b\d{4}-\d\d-\d\d\b/g) ?? [];
    const pair = s.match(/\b(\d{1,2})\s*(?:au|to|a|al|[-–])\s*(\d{1,2})\b/);
    const nums = pair ? [pair[1], pair[2]] : (s.match(/\b\d{1,2}\b/g) ?? []);
    const dates = iso.length
      ? iso
      : month
        ? nums.map((n) => year + '-' + month + '-' + n.padStart(2, '0'))
        : [];
    const place = text
      .trim()
      .replace(/^add a /i, 'Add ')
      .match(/(?:\s(?:à|pour|to|in|a|en)\s+)(.+?)(?=\s+(?:du|le|from|on|del|el|de|in|\d)|$)/iu)?.[1];
    const [start, end = start] = dates;
    if (
      !valid(start) ||
      !valid(end) ||
      end < start ||
      dates.length > 2 ||
      start < year + '-01-01' ||
      end > year + '-12-31' ||
      words.filter((w) => months.has(w)).length > 1 ||
      years.length > 1
    )
      return { ...result, kind: 'badDate' };
    return {
      ...result,
      kind: 'create',
      start,
      end,
      place: place && !/^\d/.test(place) ? place : '',
      type: /\brtt\b/.test(s) ? 'rtt' : /\b(cp|conges|leave|permiso)\b/.test(s) ? 'cp' : 'trip',
    };
  }
  let kind = 'help';
  if (/compar|versus|\bvs\b/.test(s) || years.length > 1) kind = 'compare';
  else if (/wrapped|bilan|recap|resumen/.test(s)) kind = 'wrapped';
  else if (/garde|childcare|daycare|cuidado/.test(s)) kind = 'care';
  else if (/econom|budget|depens|cout|sav(e|ing)|cost|ahorr|presupuesto|gastos/.test(s)) kind = 'budget';
  else if (/sold[e]|restant|balance|remaining|quedan|combien de (cp|rtt)|left|saldo/.test(s))
    kind = 'balance';
  else if (/vacan|partir|jour|days?|pont|weekend|break|holiday|viaj|dias?|puente|family|famille/.test(s))
    kind = 'window';
  return {
    ...result,
    kind,
    duration: Number(s.match(/\b(\d{1,2})\s*(?:jours?|days?|dias?)/)?.[1] ?? 0),
    limit: Number(
      s.match(/(?:pos\w*|using|con|avec|with|use|only|seulement|solo)\s+(?:seulement |only )?(\d{1,2})\b/)?.[1] ??
        s.match(/(\d+)\s*(?:cp|rtt)/)?.[1] ??
        35,
    ),
    target: Number(s.match(/(\d+)\s*(?:€|euros?|\$)/)?.[1] ?? 0),
  };
}

export function windows(plan, q, now = today(), rank = x=>x) {
  const { parents, entries } = summary(plan),
    kids = plan.family.filter((x) => x.role === 'child');
  if (!parents.length || q.duration > 31) return [];
  const year = bounds(plan.year),
    out = [];
  const dates = [...days(now > year.start ? now : year.start, year.end)].filter(
    (d) => !q.month || d.slice(5, 7) === q.month,
  );
  const blocked = new Set(
    dates.filter(
      (d) => [...entries, ...plan.exclusions].some((v) => includes(v, d)) || kids.some((k) => !atHome(k, d)),
    ),
  );
  for (let i = 0; i < dates.length; i++) {
    const people = parents.map((p) => ({ ...p, credit: [...p.credit], used: 0 }));
    let school = 0;
    for (let j = i; j < Math.min(dates.length, i + (q.duration || 16)); j++) {
      const d = dates[j],
        n = j - i + 1;
      if (blocked.has(d)) break;
      if (kids.some((k) => onBreak(plan, k, d))) school++;
      if (
        q.family &&
        ![0, 6].includes(new Date(d).getUTCDay()) &&
        !plan.holidays.some((x) => x.date === d) &&
        kids.some((k) => k.schooled !== false && !onBreak(plan, k, d))
      )
        break;
      if (
        !people.every((p) => {
          if (!onDuty(plan, p, d)) return true;
          if (++p.used > q.limit) return false;
          const type = canUse(p, 'rtt', d) && p.expiry < year.end ? 'rtt' : canUse(p, 'cp', d) ? 'cp' : 'rtt';
          if (!canUse(p, type, d)) return false;
          spend(p, type, d);
          return true;
        })
      )
        break;
      if (q.duration ? n !== q.duration : n < 3) continue;
      const cost = Math.max(...people.map((p) => p.used));
      out.push(rank({ start: dates[i], end: d, n, cost, school, score: n / (cost + 1) + school / n }));
    }
  }
  const best = [];
  for (const x of out.sort((a, b) => b.score - a.score || b.n - a.n)) {
    if (!best.some((y) => x.start <= y.end && y.start <= x.end)) best.push(x);
    if (best.length === 3) break;
  }
  return best;
}

export function recap(plan) {
  const s = summary(plan),
    care = carePlan(plan),
    leaves = s.entries.filter(activeLeave);
  const year = bounds(plan.year),
    recorded = leaves.filter((x) => x.actual != null && planned(x) > 0 && includes(year, x.start));
  const places = [...new Set(leaves.map((v) => v.travel?.destination?.trim()).filter(Boolean))];
  let count = 0,
    run = null,
    best = null;
  for (const d of days(year.start, year.end)) {
    const mask = leaves.reduce((m, v) => (includes(v, d) ? m | slot(v) : m), 0);
    count += units(mask);
    const paid = s.parents.some((p) => p.busy.has(d));
    if (mask === 3 || (s.parents.length && s.parents.every((p) => !onDuty(plan, p, d)))) {
      run ??= { start: d, n: 0, charged: 0 };
      run.n++;
      run.charged += Number(paid);
      if (run.charged && run.n >= 3 && (!best || run.n / run.charged >= best.n / best.charged))
        best = { ...run, end: d };
    } else run = null;
  }
  return {
    year: plan.year,
    count,
    places,
    best,
    together: care.metrics.together,
    longest: care.metrics.longest,
    forecast: s.forecast,
    actual: s.actual,
    delta: recorded.length ? round(recorded.reduce((n, x) => n + planned(x) - x.actual, 0)) : null,
    photos: (plan.kit?.journals ?? [])
      .filter((j) => leaves.some((v) => v.id === j.id))
      .flatMap((j) => j.photos),
  };
}

// Only carry constraints between date searches. Never infer edits from a follow-up.
export function followUp(text,current,previous){
 const q=parse(text,current);
 if(previous?.kind!=='window'||!['window','help'].includes(q.kind))return q;
 const s=plain(text.trim()).replace(/^[¿¡]/,"");
 if(/\b(supprim\w*|effac\w*|annul\w*|delete|remove|cancel|borr\w*|elimin\w*)\b/.test(s))return q;
 if(!/^(et|and|y|mais|but|pero|plutot|instead|avec|with|con|en|in|seulement|only|solo)\b/.test(s)&&!(q.kind==='help'&&(q.month||q.years.length)))return q;
 const limitOnly=/\b(pos\w*|using|con|avec|with|only|only using|seulement|solo)\s+(\d{1,2})\b/.exec(s);
 return {...q,kind:'window',year:q.years.length?q.year:previous.year,month:q.month??previous.month,
 family:/sans enfants|without children|sin ninos/.test(s)?false:q.family||previous.family,
 duration:limitOnly&&!/\d+\s*(jours|days|dias).*?(avec|with|con|using|pos)/.test(s)?previous.duration:q.duration||previous.duration,
 limit:limitOnly?Number(limitOnly[2]):q.limit===35?previous.limit:q.limit};
}
