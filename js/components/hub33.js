import { e, h, t, money } from '../ui.js?v=31';

export const tr = (fr, en, es) => ({ fr, en, es })[document.documentElement.lang] || fr;
export const btn = (id, label, primary = false) =>
  `<button type="button" class="${primary ? 'primary' : 'secondary'}" data-do="${id}">${label}</button>`;
export const field = (key, label, value = '', type = 'number', attrs = 'min="0" max="1000000" step="0.01"') =>
  `<label>${label}<input required name="${key}" type="${type}" value="${e(value)}" ${attrs}></label>`;
export const select = (key, label, values, current) =>
  `<label>${label}<select name="${key}">${values.map(([id, text]) => `<option value="${e(id)}" ${String(current) === String(id) ? 'selected' : ''}>${e(text)}</option>`).join('')}</select></label>`;
export const submit = (label) => `<button class="primary" type="submit">${label}</button>`;
export const form = (id, body, label = h('save')) =>
  `<form class="grid29" id="${id}">${body}${submit(label)}</form>`;
export const row = (title, value) => `<div class="line33"><span>${title}</span><b>${value}</b></div>`;
export const monthName = (m) =>
  new Intl.DateTimeFormat(document.documentElement.lang, { month: 'long' }).format(new Date(2027, m, 15));
const titles = () => ({
  intelligence: tr('Bilan des congés', 'Leave review', 'Análisis de permisos'),
  explorer: 'Escale Explorer',
  wallet: 'Escale Wallet',
});

export async function hub(ctx, panel) {
  const modules = {
    intelligence: () => Promise.resolve({ render: intelligence }),
    explorer: () => import('./explorer33.js'),
    wallet: () => import('./wallet33.js'),
  };
  if (!ctx.live()) return;
  const names = titles();
  ctx.open(
    names[panel],
    `<section class="lab29" id="hub33"><div class="quickline">${Object.keys(names)
      .map((k) => btn(k, names[k], k === panel))
      .join('')}</div><p role="alert"></p><div id="body33">${h('loading')}</div></section>`,
  );
  const root = document.querySelector('#hub33'),
    body = root.querySelector('#body33');
  const active = () => root.isConnected && root.closest('dialog')?.open && ctx.live();
  const studio = structuredClone(
    ctx.live().studio33 ?? {
      learn: false,
      wishes: [],
      pins: [],
      pack: [],
      vouchers: [],
      goal: 0,
      deposits: [],
      daily: {},
    },
  );
  const persist = () => {
    if (active()) ctx.save({ studio33: structuredClone(studio) }, false);
  };
  const error = (message = t('actionError')) => {
    root.querySelector('[role=alert]').textContent = message;
  };
  const controller = new AbortController();
  const observer = new MutationObserver(() => {
    if (!root.isConnected || !root.closest('dialog')?.open) {
      controller.abort();
      observer.disconnect();
    }
  });
  observer.observe(root.closest('dialog'), { childList: true, attributes: true, attributeFilter: ['open'] });
  const actions = {},
    forms = {};
  root.onclick = async (ev) => {
    const cmd = ev.target.closest('[data-do]')?.dataset.do;
    if (!cmd) return;
    error('');
    if (Object.hasOwn(modules, cmd)) return hub(ctx, cmd);
    const [key, index] = cmd.split(':');
    try {
      await actions[key]?.(Number(index), ev.target);
    } catch {
      error();
    }
  };
  root.onsubmit = async (ev) => {
    ev.preventDefault();
    error('');
    try {
      await forms[ev.target.id]?.(Object.fromEntries(new FormData(ev.target)), ev.target);
    } catch {
      error();
    }
  };
  try {
    const { render } = await modules[panel]();
    if (active())
      await render({
        ctx,
        state: ctx.live(),
        root: body,
        studio,
        persist,
        active,
        actions,
        forms,
        error,
        signal: controller.signal,
      });
  } catch (err) {
    console.error(err);
    if (active()) {
      body.textContent = '';
      error();
    }
  }
}
async function intelligence({ ctx, state, studio, root, persist, forms, actions, active, signal, error }) {
  const labels = [
    tr('Repos par jour posé', 'Rest per leave day', 'Descanso por día'),
    tr('Garde couverte', 'Care covered', 'Cuidado cubierto'),
    tr('Équilibre parental', 'Parent balance', 'Equilibrio parental'),
    tr('Budget respecté', 'Budget fit', 'Presupuesto'),
  ];
  const goals = [
    ['rest', tr('Repos', 'Rest', 'Descanso')],
    ['family', tr('Temps en famille', 'Family time', 'En familia')],
    ['economy', tr('Coût net', 'Net cost', 'Coste neto')],
  ];
  root.innerHTML = `<div class="quickline"><b>${state.year}</b> <button class="secondary" data-action="assistant30">✦ Escale AI</button></div>
 <div id="audit33" aria-live="polite">${h('loading')}</div>
 <h3>${tr('Trouver une période', 'Find dates', 'Buscar fechas')}</h3>
 ${form('rank33', select('goal', tr('Objectif', 'Goal', 'Objetivo'), goals, 'rest') + select('month', tr('Mois', 'Month', 'Mes'), [['', tr('Tous', 'Any', 'Todos')], ...Array.from({ length: 12 }, (_, m) => [String(m + 1).padStart(2, '0'), monthName(m)])], '') + field('duration', tr('Durée (jours)', 'Duration (days)', 'Duración (días)'), 7, 'number', 'min="3" max="31"') + field('limit', tr('Maximum par parent', 'Max per parent', 'Máximo por progenitor'), 5, 'number', 'min="0" max="31"') + field('daily', tr('Budget par jour', 'Daily budget', 'Coste diario'), state.annual?.[state.year]?.daily ?? 80), tr('Comparer', 'Compare', 'Comparar'))}
 <label><input id="learn33" type="checkbox" ${studio.learn ? 'checked' : ''}> ${tr('Utiliser mes habitudes locales pour favoriser mes mois de départ fréquents', 'Use my local history to favor frequent departure months', 'Usar mi historial local para priorizar meses frecuentes')}</label>
 <div id="choices33" aria-live="polite"></div>`;
  const view = root.querySelector('#audit33'),
    out = root.querySelector('#choices33');
  const plan = ctx.forYear(state.year);
  delete plan.studio33;
  let worker,
    serial = 0;
  const draw = ({ review: r, choices }, cfg) => {
    if (!active()) return;
    const issues = {
      negative: tr('Solde négatif ou RTT tardif', 'Overdrawn or late RTT', 'Saldo negativo o RTT tardío'),
      expires: tr('À utiliser avant expiration', 'Use before expiry', 'Usar antes de caducar'),
      unused: tr('CP non utilisés', 'Unused leave', 'Días sin usar'),
      collision: tr(
        'Conflit de dates ou de garde',
        'Date or custody conflict',
        'Conflicto de fechas o custodia',
      ),
      duplicate: tr(
        'Référence répétée à vérifier',
        'Check repeated reference',
        'Revisar referencia repetida',
      ),
      reference: tr('Référence manquante', 'Missing booking reference', 'Falta referencia'),
      due: tr('Échéance passée à vérifier', 'Check overdue payment', 'Revisar pago vencido'),
    };
    view.innerHTML = `<div class="cards33"><article><small>${tr('Score indicatif', 'Indicative score', 'Puntuación orientativa')}</small><strong>${r.score ?? '—'} / 100</strong>
  ${r.parts.map((v, i) => row(labels[i], v ?? '—')).join('')}</article>
  <article><b>${tr('Congés · jours disponibles pour la garde', 'Leave · available care days', 'Permisos · días disponibles para cuidado')}</b>${r.parents.map((p) => row(e(p.name), p.used + ' · ' + p.care)).join('')}
  <button class="secondary" data-action="careDesk">${h('needCare')} · ${r.gaps.length}</button></article></div>
  <details><summary>${tr('Comment lire le score ?', 'How to read the score', 'Cómo leer el resultado')}</summary>${tr('Moyenne des critères disponibles. Repos = 50 × jours de congé calendaires / jours ouvrés déduits, plafonné à 100. Garde = part des jours couverts. Équilibre = 100 moins l’écart de consommation des droits en points. Budget = plafond / prévision, limité à 100 %.', 'Mean of available criteria. Rest = 50 × calendar leave / charged workdays, capped at 100. Care = covered share. Balance = 100 minus the gap in allowance use in points. Budget = cap / forecast, up to 100%.', 'Media de los datos disponibles. Descanso = 50 × días naturales / laborables usados, máximo 100. Cuidado = porcentaje cubierto. Equilibrio = 100 menos la diferencia de uso en puntos. Presupuesto = límite / previsión, máximo 100 %.')}</details>
  ${r.unknown ? `<p>${tr('Calendrier scolaire incomplet.', 'Incomplete school calendar.', 'Calendario escolar incompleto.')}</p>` : ''}
  ${r.alerts.map(([k, text]) => row(issues[k], e(text))).join('')}
  ${r.moves.map((x, i) => `<article>${e(x.title)} · ${x.old} → ${x.start} · ${tr('Repos consécutif', 'Consecutive days off', 'Descanso consecutivo')} ${x.before} → ${x.after} ${btn('move33:' + i, h('edit'))}</article>`).join('')}`;
    actions.move33 = (i) => {
      const m = r.moves[i],
        v = ctx.live().vacations.find((x) => x.id === m.id);
      ctx.edit('vacations', { ...v, start: m.start, end: m.end }, m.id);
    };
    out.innerHTML =
      `<p>${tr('Repos : durée / (1 + congés). Famille : priorité aux vacances scolaires. Économie : séjour moins garde évitable, avec pénalité de 10 % du tarif journalier par jour posé.', 'Rest: length / (1 + leave). Family: school breaks first. Economy: stay less potential care savings, plus 10% of the daily rate per leave day.', 'Descanso: duración / (1 + permisos). Familia: vacaciones escolares. Ahorro: estancia menos cuidados evitables, más 10 % del precio diario por día de permiso.')} ${cfg.learn ? tr('Bonus habitudes ≤ 0,25.', 'Habit bonus ≤ 0.25.', 'Bonus de hábitos ≤ 0,25.') : ''}</p>` +
      (choices
        .map(
          (x, i) =>
            `<article><b>${x.start} → ${x.end}</b>${row(h('schoolHolidays'), x.school)}${row(tr('Jours à poser au maximum', 'Maximum leave days', 'Días de permiso máximos'), x.cost)}${row(tr('Coût net estimé', 'Estimated net cost', 'Coste neto estimado'), money(cfg.daily * x.n) + ' − ' + money(x.saved) + ' = ' + money(x.expense))}${btn('draft:' + i, h('newTrip'))}</article>`,
        )
        .join('') || h('emptyIdeas'));
    actions.draft = (i) =>
      ctx.edit('vacations', {
        type: 'trip',
        title: t('newTrip'),
        start: choices[i].start,
        end: choices[i].end,
      });
  };
  const compute = async (d) => {
    const config = { ...d, duration: +d.duration, limit: +d.limit, daily: +d.daily, learn: studio.learn };
    const rev = ++serial;
    worker?.terminate();
    out.textContent = t('loading');
    const fallback = async () => {
      try {
        const m = await import('../modules/planner33.js');
        if (active() && rev === serial)
          draw({ review: m.audit(plan), choices: m.rank(plan, config) }, config);
      } catch {
        error();
      }
    };
    try {
      worker = new Worker(new URL('../modules/worker33.js', import.meta.url), { type: 'module' });
      worker.onmessage = (ev) => {
        if (rev === serial) {
          worker.terminate();
          draw(ev.data, config);
        }
      };
      worker.onerror = (ev) => {
        ev.preventDefault();
        worker.terminate();
        fallback();
      };
      worker.postMessage({ plan, config });
    } catch {
      fallback();
    }
  };
  signal.addEventListener('abort', () => worker?.terminate());
  forms.rank33 = compute;
  const formEl = root.querySelector('#rank33');
  root.querySelector('#learn33').onchange = (ev) => {
    studio.learn = ev.target.checked;
    persist();
    formEl.requestSubmit();
  };
  formEl.requestSubmit();
}
