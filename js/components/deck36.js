import { e, h, money } from '../ui.js?v=31';
import { today } from '../modules/dates.js';
import { account } from '../modules/allowance.js';
export const tr = (fr, en, es) => ({ fr, en, es })[document.documentElement.lang] || fr;
export const titles = () => [
  tr('Mon espace', 'My space', 'Mi espacio'),
  tr('Calendrier avancé', 'Smart calendar', 'Calendario avanzado'),
  tr('Famille', 'Family Hub', 'Familia'),
  tr('Commandes', 'Commands', 'Comandos'),
];
export const names = () => [
  tr('Prochain départ', 'Next trip', 'Próximo viaje'),
  tr('Solde CP + RTT', 'CP + RTT left', 'Saldo CP + RTT'),
  tr('Prochain jour férié', 'Next holiday', 'Próximo festivo'),
  tr('Budget voyages', 'Travel budget', 'Presupuesto'),
  tr('Épargne', 'Savings', 'Ahorros'),
  tr('Prochain pont', 'Next bridge', 'Próximo puente'),
  tr('Météo enregistrée', 'Saved weather', 'Tiempo guardado'),
  tr('Préparatifs', 'Packing', 'Equipaje'),
];
export const readPrefs = (p) => {
  try {
    return JSON.parse(p('deck36')) || {};
  } catch {
    return {};
  }
};
export const orderOf = (o) => o.order || names().map((_, i) => i);
const actionNames = ['space36', 'smart36', 'family36', 'commands36'];
export function deck(plan, pref, ideas) {
  const root = document.querySelector('#deck36'),
    o = readPrefs(pref),
    now = today(),
    p = plan.family.find((x) => x.role === 'parent');
  const trips = plan.vacations
      .filter((x) => x.status !== 'rejected' && (x.type === 'trip' || x.travel))
      .sort((a, b) => a.start.localeCompare(b.start)),
    next = trips.find((x) => x.end >= now),
    a = p && account(plan, p);
  const packs = next?.travel?.packing || [],
    s = plan.studio33,
    holiday = plan.holidays.filter((x) => x.date >= now).sort((a, b) => a.date.localeCompare(b.date))[0],
    bridge = ideas.filter((x) => x.start >= now).sort((a, b) => a.start.localeCompare(b.start))[0];
  const weather = plan.smart36?.weather;
  const values = [
    next &&
      next.title +
        ' · ' +
        Math.max(0, (Date.parse(next.start) - Date.parse(now)) / 864e5) +
        ' ' +
        h('daysLabel33'),
    a && p.name + ' · ' + (a.cp + a.rtt),
    holiday && holiday.name + ' · ' + holiday.date,
    money(
      trips
        .filter((x) => x.start.startsWith(String(plan.year)))
        .reduce((n, x) => n + Object.values(x.budget || {}).reduce((a, b) => a + b, 0), 0),
    ),
    s && money(s.deposits.reduce((n, x) => n + x.amount, 0)) + ' / ' + money(s.goal),
    bridge && bridge.start + ' · ' + bridge.duration + ' / ' + bridge.cost,
    weather && weather.place + ' · ' + weather.day + ' · ' + weather.temp + '°C',
    packs.length ? packs.filter((x) => x.done).length + ' / ' + packs.length : null,
  ];
  const shortcut = (id) => {
    const el = document.querySelector('#tools [data-action="' + CSS.escape(id) + '"]');
    return el
      ? '<button class="secondary" data-favorite36="' + e(id) + '">★ ' + e(el.textContent) + '</button>'
      : '';
  };
  root.innerHTML =
    '<div class="bar36">' +
    titles()
      .map(
        (label, i) =>
          '<button type="button" class="secondary" data-action="' +
          actionNames[i] +
          '">' +
          ['◫', '▦', '◎', '⌘'][i] +
          ' ' +
          label +
          '</button>',
      )
      .join('') +
    '</div><div class="bar36">' +
    (o.fav || []).map(shortcut).join('') +
    '</div><div class="tiles36">' +
    orderOf(o)
      .filter((i) => o.visible?.includes(i))
      .map(
        (i) =>
          '<button class="secondary" data-tile36="' +
          i +
          '" data-large="' +
          !!o.large?.includes(i) +
          '"><small>' +
          names()[i] +
          '</small><strong>' +
          e(values[i] ?? '—') +
          '</strong></button>',
      )
      .join('') +
    '</div>';
}
export function enhancements(actions, view) {
  document.querySelector('#deck36').onclick = (ev) => {
    const tile = ev.target.closest('[data-tile36]');
    if (tile) {
      const n = +tile.dataset.tile36;
      if (n === 6 && document.querySelector('#intro .sky')) document.querySelector('#intro .sky').click();
      else
        actions[
          [
            'explorer32',
            'smart36',
            'smart36',
            'wallet33',
            'wallet33',
            'intelligence31',
            'explorer32',
            'kit29',
          ][n]
        ]();
    }
    const fav = ev.target.closest('[data-favorite36]');
    if (fav)
      document.querySelector('#tools [data-action="' + CSS.escape(fav.dataset.favorite36) + '"]')?.click();
  };
  const hero = document.querySelector('#intro'),
    calendar = document.querySelector('#planning');
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([entry]) => hero.classList.toggle('paused36', !entry.isIntersecting)).observe(
      hero,
    );
  const weak = (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2;
  document.documentElement.classList.toggle('lite36', weak);
  let start;
  calendar.addEventListener(
    'touchstart',
    (ev) => {
      start =
        ev.touches.length === 1 && !calendar.classList.contains('moving') && !ev.target.closest('.gantt')
          ? ev.touches[0]
          : null;
    },
    { passive: true },
  );
  calendar.addEventListener(
    'touchend',
    (ev) => {
      if (!start) return;
      const x = ev.changedTouches[0].clientX - start.clientX,
        y = ev.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(x) < 85 || Math.abs(y) > 35 || view() === 'gantt' || calendar.querySelector('.dragging'))
        return;
      const prev = x > 0;
      actions[
        view() === 'week' ? (prev ? 'prevWeek' : 'nextWeek') : (prev ? 'previous-' : 'next-') + view()
      ]?.();
    },
    { passive: true },
  );
  document.querySelector('#quick').addEventListener(
    'click',
    (ev) => {
      if (!ev.target.closest('#quick>button')) return;
      const box = document.querySelector('#quick>div');
      box.querySelector('[data-context36]')?.remove();
      const inView = (id) => {
        const el = document.querySelector(id);
        if (!el || el.hidden) return false;
        const b = el.getBoundingClientRect();
        return b.top < innerHeight * 0.75 && b.bottom > 0;
      };
      const i = inView('#planning') ? 1 : inView('#agenda') ? 2 : inView('#travel') ? 4 : 3;
      box.insertAdjacentHTML(
        'afterbegin',
        '<button class="secondary" data-context36 data-action="' +
          (actionNames[i] || 'explorer32') +
          '">' +
          (titles()[i] || 'Escale Explorer') +
          '</button>',
      );
    },
    true,
  );
}
