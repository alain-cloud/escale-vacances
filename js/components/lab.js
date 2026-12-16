import { h, t, e, uid, money } from '../ui.js?v=29';
import { copyPeriods, sideBySide, routes } from '../modules/routes.js';
import { clashes } from '../modules/allowance.js';
import { overlaps, bounds, today } from '../modules/dates.js';

const $ = (s) => document.querySelector(s);
const field = (key, value, max = 100000000, min = 0) =>
  `<label>${h(key)}<input type="number" step="${['daily', 'cap'].includes(key) ? '0.01' : '1'}" min="${min}" max="${max}" name="${key}" value="${value ?? ''}" ${key === 'cap' ? '' : 'required'}></label>`;
let cache;
async function compute(years, config) {
  const key = JSON.stringify([today(), years, config]);
  if (cache?.key === key) return cache.value;
  let thread, value;
  try {
    thread = new Worker(new URL('../modules/routesWorker.js', import.meta.url), { type: 'module' });
    value = await new Promise((ok, fail) => {
      thread.onmessage = (ev) => ok(ev.data);
      thread.onerror = fail;
      thread.postMessage({ years, config });
    });
  } catch {
    value = years.map((y) => routes(y, config));
  } finally {
    thread?.terminate();
  }
  cache = { key, value };
  return value;
}
function result({ year, unknown, options, alternatives }) {
  return `<h3>${year}</h3>${alternatives.map((x) => `<p>${h('restMax')} · ${x.from} → ${x.to} · ${h('saving')} ${money(x.saving)}</p>`).join('')}${unknown ? `<p class="warning">${h('incomplete')}</p>` : ''}<div class="plans29">${options
    .map(
      (p, i) => `<article>
    <h3>${h(p.goal)}</h3><p>${h(p.goal + 'Why')}</p>
    ${
      p.used
        ? `<strong>${p.duration} / ${p.used} · ×${(p.duration / p.used).toFixed(2)}</strong>
    <meter min="0" max="${Math.max(...options.map((x) => x.duration))}" value="${p.duration}"></meter>
    <p>${h('routeCost')} ${money(p.cost)}<br>${h('saving')} ${money(p.saved)}<br>${h('withTrips')} ${money(p.net)}</p>`
        : h('emptyIdeas')
    }
    ${p.people.map((x) => `<p>${e(x.name)} · ${x.cp} CP + ${x.rtt} RTT${x.left > 0 ? `<br><small>${h('expires')} · ${x.left} RTT · ${x.expiry}</small>` : ''}</p>`).join('')}
    ${
      p.used
        ? `<details><summary>${h('calendar')} · ${p.breaks.length}</summary>${p.breaks.map((b) => `<p>${b.start} → ${b.end}<br>${b.n} / ${b.count} · ${money(b.price)} − ${money(b.fees)}</p>`).join('')}</details>
    <button class="primary" data-pick="${year}-${i}">${h('applyPlan')}</button>`
        : ''
    }</article>`,
    )
    .join('')}</div>`;
}
export function lab({ state, open, save, forYear }) {
  const a = state.annual?.[state.year] ?? {};
  open(
    t('lab'),
    `<div class="lab29"><p>${h('labHelp')}</p><form id="whatIf" class="grid29">
    ${field('cap', a.cap)}${field('daily', a.daily ?? 0)}${field('reserve', a.reserve ?? 0)}${field('maxDays', 35, 366, 1)}${field('horizon', 1, Math.min(3, 2200 - state.year), 1)}
    <button class="primary">${h('runLab')}</button></form>
    <section id="projections" aria-live="polite"></section></div>`,
  );
  const form = $('#whatIf'),
    out = $('#projections');
  let generation = 0;
  form.oninput = () => {
    generation++;
    out.replaceChildren();
  };
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const id = ++generation;
    const c = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v === '' ? null : Number(v)]));
    out.textContent = t('loading');
    try {
      const data = await compute(
        Array.from({ length: c.horizon }, (_, i) => forYear(state.year + i)),
        c,
      );
      if (generation !== id || !out.isConnected) return;
      out.innerHTML = data.map(result).join('');
      out.onclick = (ev) => {
        if (!ev.target.dataset.pick) return;
        const [year, i] = ev.target.dataset.pick.split('-').map(Number);
        const plan = data.find((x) => x.year === year).options[i];
        save({
          vacations: state.vacations.concat(plan.rows.map((r) => ({ ...r, id: uid(), title: t(plan.goal) }))),
        });
      };
    } catch {
      out.textContent = t('actionError');
    }
  };
}

export function periods({ state, open, save, forYear }) {
  const rows = state.vacations.filter((v) => v.status !== 'rejected' && overlaps(v, bounds(state.year)));
  open(
    t('periodTool'),
    `<div class="lab29"><label>${h('monthly')}<select id="sideMonth">${Array.from({ length: 12 }, (_, i) => `<option>${String(i + 1).padStart(2, '0')}</option>`).join('')}</select></label>
    <div class="care-scroll" id="parentDays"></div><p>${h('copyHelp')}</p>
    <form id="batch">${rows.map((v, i) => `<label class="inline"><input name="period" type="checkbox" value="${i}">${v.start} · ${e(v.title)}</label>`).join('') || h('emptyIdeas')}
    <div class="quickline"><button type="button" class="secondary" id="allPeriods">${h('selectPeriods')}</button>
    <label>${h('start')}<input type="date" name="target" min="1900-01-01" max="2199-12-31" value="${state.year}-01-01"></label>
    <button class="secondary" value="paste">${h('paste')}</button>${field('year', Math.min(2199, state.year + 1), 2199, 1900)}
    <button class="secondary" value="year">${h('duplicate')}</button></div></form><div id="copyPreview" aria-live="polite"></div></div>`,
  );
  const month = $('#sideMonth');
  month.onchange = () => {
    const { dates, parents } = sideBySide(forYear(state.year), month.value);
    $('#parentDays').innerHTML =
      `<table><thead><tr><th>${h('date')}</th>${parents.map((p) => `<th>${e(p.name)}</th>`).join('')}</tr></thead><tbody>${dates.map((row) => `<tr>${row.map((v) => `<td>${h(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  };
  month.onchange();
  const out = $('#copyPreview'),
    form = $('#batch');
  form.oninput = () => out.replaceChildren();
  $('#allPeriods').onclick = () => {
    form.querySelectorAll('[name=period]').forEach((x) => (x.checked = true));
    form.oninput();
  };
  form.onsubmit = (ev) => {
    ev.preventDefault();
    const d = new FormData(form),
      selected = d.getAll('period').map((i) => rows[i]);
    const copies = copyPeriods(
      selected,
      d.get('target'),
      ev.submitter?.value === 'year' ? Number(d.get('year')) : 0,
    );
    const conflict = copies.some(
      (v, i) =>
        v.end > '2199-12-31' ||
        clashes({ ...state, vacations: [...state.vacations, ...copies.slice(0, i)] }, v).length,
    );
    out.innerHTML =
      copies.map((v) => `<p>${e(v.title)} · ${v.start} → ${v.end}</p>`).join('') +
      (conflict
        ? h('overlap')
        : copies.length
          ? `<button class="primary">${h('save')}</button>`
          : h('selectPeriods'));
    if (out.querySelector('button'))
      out.querySelector('button').onclick = () =>
        save({ vacations: [...state.vacations, ...copies.map((v) => ({ ...v, id: uid() }))] });
  };
}
