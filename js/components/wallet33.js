import { tr, btn, form, select, row, field } from './hub33.js';
import { e, h, t, money } from '../ui.js?v=31';
import { wallet, annualRows, voucherBalance } from '../modules/planner33.js';
import { add, today } from '../modules/dates.js';
import { currencies } from '../modules/finance.js';
import { kitPanel } from './kit.js';

const positive = (name, label, value = '') =>
  field(name, label, value, 'number', 'min="0.01" max="1000000" step="0.01"');
const sum = (list) => list.reduce((s, x) => s + Math.round(x.amount * 100), 0) / 100;
export function render({ ctx, state, studio, root, persist, actions, forms, error }) {
  const now = today();
  const savings = tr('Cagnotte', 'Savings', 'Ahorros'),
    voucher = tr('Chèques-vacances', 'Holiday vouchers', 'Vales de vacaciones');
  const actual = tr('Dépenses enregistrées', 'Recorded expenses', 'Gastos registrados');
  const daily = tr('Disponible par jour', 'Daily allowance', 'Disponible por día');
  const due = tr('Expiration', 'Expiry', 'Caducidad');
  const date = tr('Date', 'Date', 'Fecha');
  const currency = state.currency ?? 'EUR';
  const rows = wallet(state, now);
  const trips = state.vacations.filter((v) => v.status !== 'rejected');
  const openBook = (i) => kitPanel({ ...ctx, state: ctx.live() }, 'journal', i);
  const history = annualRows(rows);
  const rates = currencies.flatMap((code) => {
    try {
      const data = JSON.parse(localStorage.getItem('escale-rate:' + currency + code));
      if (data?.rate > 0) return [row('1 ' + currency + ' · ' + e(data.date), e(data.rate) + ' ' + code)];
      const reverse = JSON.parse(localStorage.getItem('escale-rate:' + code + currency));
      if (reverse?.rate > 0)
        return [row('1 ' + code + ' · ' + e(reverse.date), e(reverse.rate) + ' ' + currency)];
    } catch {}
    return [];
  });
  root.innerHTML = `<div class="quickline"><button class="secondary" data-action="finance">${h('finance')} · ${currency}</button>${btn('journal33', h('journal') + ' · OCR')}</div>
 <div id="fund33"></div>
 <h3>${tr('Suivi des voyages', 'Trip tracker', 'Seguimiento de viajes')}</h3>
 <small>${tr('Le carnet de dépenses prime sur le réalisé, puis les paiements. Estimation selon le coût journalier des voyages terminés, à destination identique si possible.', 'Journal entries take precedence over actuals, then payments. Forecast uses daily costs of completed trips, preferring the same destination.', 'El diario tiene prioridad sobre el gasto real y luego los pagos. Previsión por coste diario de viajes terminados, priorizando el mismo destino.')}</small>
 <div class="cards33">${
   rows
     .map(
       (x) => `<article><b>${e(x.destination)}</b><p>${x.v.start} → ${x.v.end}</p>
 ${row(actual, money(x.spent) + ' / ' + money(x.cap))}
 ${x.remaining ? row(daily, money(x.daily) + ' × ' + x.remaining) : ''}
 ${x.prediction != null ? row(h('forecast') + ' (n=' + x.sample + ')', money(x.prediction)) : ''}
 ${x.warning ? `<p role="alert">${x.spent > x.cap ? h('overBudget') : tr('Risque de dépassement au rythme actuel', 'Overrun likely at this pace', 'Riesgo de exceder el límite')}</p>` : ''}
 <div class="quickline">${btn('journal33:' + trips.indexOf(x.v), h('ledger'))}<button class="secondary" data-edit="vacations" data-id="${e(x.v.id)}">${h('edit')}</button></div></article>`,
     )
     .join('') || `<button class="secondary" data-action="create-leave">${h('newTrip')}</button>`
 }</div>
 <details><summary>${tr('Comparaison annuelle', 'Annual comparison', 'Comparación anual')}</summary>
 ${
   history
     .map(
       ([
         year,
         x,
       ]) => `<article><b>${year}</b>${row(actual, money(x.spent) + ' / ' + money(x.cap))}${[...x.places].map(([k, v]) => row(e(k), money(v))).join('')}
 <h4>${h('planned')}</h4>${[...x.categories].map(([k, v]) => row(e(t(k)), money(v))).join('')}
 <h4>${actual} · ${h('ledger')}</h4>${[...x.records].map(([k, v]) => row(h(k), money(v))).join('') || '—'}</article>`,
     )
     .join('') || h('noBooking')
 }</details>
 <details><summary>${tr('Taux conservés hors ligne', 'Offline rates', 'Tipos sin conexión')}</summary>${rates.join('') || '—'}<button class="secondary" data-action="finance">${h('finance')}</button></details>
 <div id="vouchers33"></div>`;
  const funds = () => {
    const saved = sum(studio.deposits),
      months = new Map();
    for (const x of studio.deposits) {
      const k = x.date.slice(0, 7);
      months.set(k, (months.get(k) || 0) + x.amount);
    }
    root.querySelector('#fund33').innerHTML = `<article><small>${savings} · ${currency}</small>
 <strong>${money(saved)} / ${money(studio.goal)}</strong>
 <progress max="${studio.goal || 1}" value="${Math.min(saved, studio.goal)}"></progress>
 ${row(h('toSave'), money(Math.max(0, studio.goal - saved)))}
 ${form('goal33', positive('value', tr('Objectif', 'Goal', 'Objetivo'), studio.goal || ''))}
 ${form('deposit33', field('date', date, now, 'date', 'max="' + now + '"') + positive('amount', tr('Versement', 'Deposit', 'Ingreso')), h('add'))}
 ${[...months]
   .sort()
   .map(([k, v]) => row(k, money(v)))
   .join('')}
 <details><summary>${savings} · ${studio.deposits.length}</summary>${studio.deposits.map((x, i) => row(x.date + ' · ' + money(x.amount), btn('dropDeposit:' + i, h('remove')))).join('')}</details></article>`;
  };
  const vouchers = () => {
    root.querySelector('#vouchers33').innerHTML = `<h3>${voucher}</h3>
 ${form('voucher33', field('name', h('name'), '', 'text', 'maxlength="90"') + positive('value', h('amount29')) + field('until', due, now.slice(0, 4) + '-12-31', 'date', ''), h('add'))}
 <div class="cards33">${studio.vouchers
   .map((x, i) => {
     const left = voucherBalance(x);
     forms['use33_' + i] = (d) => {
       if (+d.amount > voucherBalance(x) || d.date > x.until || d.date > now) return error(h('overBudget'));
       x.uses.push({ date: d.date, amount: +d.amount });
       persist();
       vouchers();
     };
     return `<article><b>${e(x.name)}</b>${row(due, x.until)}
 ${left && x.until <= add(now, 90) ? `<p role="alert">${x.until < now ? tr('Expiré', 'Expired', 'Caducado') : tr('À utiliser bientôt', 'Use soon', 'Usar pronto')}</p>` : ''}
 <strong>${money(left)} / ${money(x.value)}</strong>
 ${x.uses.map((u) => row(u.date, '− ' + money(u.amount))).join('')}
 ${left > 0 ? form('use33_' + i, field('date', date, now < x.until ? now : x.until, 'date', 'max="' + (now < x.until ? now : x.until) + '"') + field('amount', h('amount29'), '', 'number', 'min="0.01" max="' + left + '" step=".01"'), tr('Déduire', 'Deduct', 'Descontar')) : ''}
 ${x.uses.length ? btn('undoUse:' + i, h('undo')) : ''} ${btn('dropVoucher:' + i, h('remove'))}</article>`;
   })
   .join('')}</div>`;
  };
  forms.goal33 = (d) => {
    studio.goal = +d.value;
    persist();
    funds();
  };
  forms.deposit33 = (d) => {
    studio.deposits.push({ amount: +d.amount, date: d.date });
    persist();
    funds();
  };
  forms.voucher33 = (d) => {
    studio.vouchers.push({ name: d.name, value: +d.value, until: d.until, uses: [] });
    persist();
    vouchers();
  };
  actions.undoUse = (i) => {
    studio.vouchers[i].uses.pop();
    persist();
    vouchers();
  };
  actions.dropVoucher = (i) => {
    if (confirm(h('remove') + ' ?')) {
      studio.vouchers.splice(i, 1);
      persist();
      vouchers();
    }
  };
  actions.dropDeposit = (i) => {
    studio.deposits.splice(i, 1);
    persist();
    funds();
  };
  actions.journal33 = (i) => openBook(Number.isFinite(i) ? i : 0);
  funds();
  vouchers();
}
