import { e, h, t, money } from '../ui.js?v=31';
import { tr as L } from './deck36.js';
import { btn, input, num, select, check, form, row, tab } from './panels36.js';
import { empty, km, lengthKm, reorder, improve, checklist, charge, total } from '../modules/expedition.js';
import { days, today } from '../modules/dates.js';
import { planned } from '../modules/annual.js';
import { currencies, fuel } from '../modules/finance.js';
import { picture } from './localMedia.js';
import { kitPanel } from './kit.js';
import { flush } from '../modules/vault.js';

const sequence = (a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''));
const coords = (p) => e(p.name) + ' · ' + p.lat + ', ' + p.lon;
const photo = (src) => (src ? `<img loading="eager" src="${src}" alt="">` : '');
function rates() {
  const out = [];
  try {
    for (const k of Object.keys(localStorage).filter((k) => /^escale-rate:[A-Z]{6}$/.test(k))) {
      const data = JSON.parse(localStorage.getItem(k));
      out.push(e(k.slice(12) + ' ' + data.rate + ' · ' + data.date));
    }
  } catch {}
  return out.join(' · ');
}
export function travel37(ctx, id, page = 0) {
  const s = ctx.live();
  if (!s) return;
  const trips = s.vacations.filter((v) => v.status !== 'rejected'),
    v = trips.find((x) => x.id === id) || trips[0];
  if (!v) return ctx.edit('vacations', { type: 'trip' });
  const all = structuredClone(s.expedition37 || []),
    x = all.find((p) => p.id === v.id) || empty(v.id);
  if (!all.includes(x)) all.push(x);
  const kit = structuredClone(s.kit || { places: [], docs: [], journals: [] });
  const j = kit.journals.find((p) => p.id === v.id) || {
    id: v.id,
    photos: [],
    tasks: [],
    days: [],
    ledger: [],
  };
  if (!kit.journals.includes(j)) kit.journals.push(j);
  const base = s.currency || 'EUR';
  const names = [
    L('Parcours', 'Route', 'Ruta'),
    L('Souvenirs', 'Memories', 'Recuerdos'),
    L('Départ', 'Departure', 'Salida'),
    h('ledger'),
    L('Dossier hors ligne', 'Offline folder', 'Carpeta sin conexión'),
  ];
  const labels = [
    L('Papiers', 'Documents', 'Documentos'),
    L('Réservations', 'Bookings', 'Reservas'),
    L('Assurance', 'Insurance', 'Seguro'),
    L('Activités', 'Activities', 'Actividades'),
    L('Météo', 'Weather', 'Tiempo'),
    L('Bagages', 'Luggage', 'Equipaje'),
    L('Billets', 'Tickets', 'Billetes'),
  ];
  const dates = [...days(v.start, v.end)],
    date = input(
      'date',
      t('date'),
      dates.includes(today()) ? today() : v.start,
      'date',
      `required min="${v.start}" max="${v.end}"`,
    );
  const point =
    input(
      'name',
      L('Adresse ou note', 'Address or note', 'Dirección o nota'),
      '',
      'text',
      'required maxlength="500"',
    ) +
    input('lat', 'Latitude', '', 'number', 'required step="any" min="-90" max="90"') +
    input('lon', 'Longitude', '', 'number', 'required step="any" min="-180" max="180"');
  const stages = x.stages,
    kmTotal = lengthKm(stages),
    budget = planned(v),
    daily = budget / dates.length,
    spent = j.ledger.length ? total(j.ledger) : v.actual || 0;
  const schedule = stages
    .map(
      (p, i) =>
        `<li draggable="true" data-stage="${i}"><strong>${p.date} · ${p.time}</strong> ${coords(p)} ${i ? ' · ' + km(stages[i - 1], p) + ' km' : ''} ${page === 0 ? row(btn('up' + i, '↑'), btn('down' + i, '↓'), btn('remove' + i, '×')) : ''}</li>`,
    )
    .join('');
  const list = checklist(v.start, x)
    .map(
      ({ date, n, done }, i) =>
        `<p>${page === 2 ? btn('task' + n, done ? '☑' : '☐') : done ? '☑' : '☐'} J−${n} · ${date} · ${labels[i]} ${!done && date <= today() ? '⚠' : ''}</p>`,
    )
    .join('');
  const cost = `<p>${kmTotal} km · ${L('Carburant', 'Fuel', 'Combustible')} ${money(fuel(kmTotal, x.litres, x.price))} · ${L('Péages estimés', 'Estimated tolls', 'Peajes estimados')} ${money((kmTotal * x.toll) / 100)}</p>`;
  const remaining = L('Solde', 'Remaining', 'Saldo') + ' · ' + money(budget - spent);
  const w = s.smart36?.weather,
    tr = v.travel || {};
  function content() {
    if (page === 0)
      return `<p>${L('Distances à vol d’oiseau. Glissez les lieux entre les horaires fixes.', 'Straight-line distances. Drag places between fixed time slots.', 'Distancias en línea recta. Arrastra lugares entre horarios fijos.')}</p><ol>${schedule}</ol>${cost}${btn('opt', L('Optimiser les étapes intermédiaires', 'Optimize intermediate stops', 'Optimizar paradas'))}${form('stage37', date + input('time', L('Heure', 'Time', 'Hora'), '09:00', 'time') + point, L('Ajouter une étape', 'Add stop', 'Añadir parada'))}${form('fuel37', num('litres', 'L / 100 km', x.litres) + num('price', base + ' / L', x.price) + num('toll', L('Péages', 'Tolls', 'Peajes') + ' ' + base + ' / 100 km', x.toll))}`;
    if (page === 1) {
      const points = all.flatMap((a) => a.notes),
        world = kit.places.filter((p) => p.visited);
      return `<p>${L('Toutes années', 'All years', 'Todos los años')} · ${trips.length} ${h('vacations')} · ${all.reduce((a, b) => a + lengthKm(b.stages), 0)} km · ${points.length} ${names[1]} · ${new Set(trips.map((t) => t.start.slice(0, 4))).size} ${L('années', 'years', 'años')} · ${money(trips.reduce((n, t) => n + (t.actual ?? planned(t)), 0))} · ${new Set(world.map((p) => p.country)).size} ${L('pays visités', 'countries visited', 'países visitados')}</p><div id="map37"></div>
 ${row(btn('map', h('visited')), btn('print', 'Album PDF'), btn('journal', h('kit29')))}
 ${form('note37', date + point + input('file', 'Photo', '', 'file', 'accept="image/*"'))}
 ${x.notes.map((p, i) => `<details open><summary>${p.date} · ${coords(p)}</summary>${photo(p.photo)}${btn('forget' + i, '×')}</details>`).join('')}
 ${j.days.map((d) => `<p>${d.date} · ${e(d.name)}</p>`).join('')}${j.photos.map(photo).join('')}`;
    }
    if (page === 2)
      return (
        list +
        btn(
          'offline',
          L('Préparer mon voyage hors ligne', 'Prepare my trip offline', 'Preparar mi viaje sin conexión'),
          true,
        )
      );
    if (page === 3)
      return `<p>${remaining} · ${L('Espèces', 'Cash', 'Efectivo')} ${money(x.cash - total(j.ledger.filter((r) => r.cash37)))}</p>${form('wallet37', num('cash', L('Espèces initiales', 'Starting cash', 'Efectivo inicial') + ' ' + base, x.cash) + num('fee', L('Frais carte %', 'Card fee %', 'Comisión %'), x.fee))}
 ${form(
   'bill37',
   date +
     input('name', t('ledger'), '', 'text', 'required maxlength="250"') +
     input('payer', t('payer'), '', 'text', 'required maxlength="250"') +
     num('amount', t('amount29')) +
     select(
       'currency',
       t('currency'),
       currencies.map((c) => [c, c]),
       base,
     ) +
     input(
       'rate',
       '× → ' + base,
       1,
       'number',
       'step="any" min="0.00000001" max="1000000" readonly required',
     ) +
     check('cash', L('Espèces', 'Cash', 'Efectivo')),
 )}
 ${tab(
   [t('date'), t('ledger'), 'FX', '%', base],
   j.ledger.map((r) => [
     r.date || '',
     e(r.name),
     e((r.original ?? r.amount) + ' ' + (r.currency || base) + ' × ' + (r.rate ?? 1)),
     e(r.fee37 ?? 0),
     money(r.amount),
   ]),
 )}
 ${tab(
   [t('date'), t('budget'), t('ledger'), '±'],
   dates.map((d) => {
     const a = total(j.ledger.filter((r) => r.date === d));
     return [d, money(daily), money(a), money(daily - a)];
   }),
 )}${btn('journal', h('kit29'))}`;
    return `<h3>${e(v.title)} · ${e(tr.destination || '')}</h3>${v.start} → ${v.end}<p>${remaining}</p>${cost}<ol>${schedule}</ol>
 ${[...(tr.stops || []), ...(tr.bookings || [])].map((b) => `<p>${b.when} ${b.hour} · ${e(b.description)} ${e(b.reference || '')}</p>`).join('')}
 ${list}${[...(tr.packing || []), ...j.tasks].map((p) => `<p>${p.done ? '☑' : '☐'} ${e(p.description || p.label)}</p>`).join('')}
 <p>${w ? e(w.place) + ' · ' + w.day + ' · ' + w.temp + ' °C' : ''}</p><p>${rates()}</p>
 ${kit.docs.map((d, i) => check('doc' + i, e(d.name) + ' · ' + d.until, x.docs?.includes(d.box.ciphertext.slice(-32)))).join('')}
 ${row(btn('prepare', L('Préparer mon voyage hors ligne', 'Prepare my trip offline', 'Preparar mi viaje sin conexión'), true), btn('docs', h('docs')), btn('print', 'PDF'))}`;
  }
  ctx.open(
    'Travel Assistant',
    `<section class="panel36" id="trip37">${row(
      select(
        'trip37',
        t('travel'),
        trips.map((a) => [a.id, a.title + ' · ' + a.start]),
        v.id,
      ),
      btn('new', h('newTrip')),
    )}<nav class="tabs36">${names.map((n, i) => btn('page' + i, n, i === page)).join('')}</nav><p role="status"></p>${content()}</section>`,
  );
  const root = document.querySelector('#trip37'),
    status = root.querySelector('[role=status]');
  const show = (i) => travel37(ctx, v.id, i);
  const save = () => {
    if (root.isConnected && root.closest('dialog')?.open && ctx.live() === s) {
      const scroll = root.parentElement.scrollTop;
      ctx.save({ expedition37: all, kit }, false);
      show(page);
      document.querySelector('#dialog').scrollTop = scroll;
    } else status.textContent = t('actionError');
  };
  const bill = root.querySelector('#bill37');
  if (bill)
    bill.elements.currency.onchange = () => {
      const c = bill.elements.currency.value,
        rate = bill.elements.rate;
      rate.readOnly = c === base;
      rate.value = c === base ? 1 : '';
      status.textContent = '';
      if (c !== base)
        try {
          const direct = JSON.parse(localStorage.getItem('escale-rate:' + c + base)),
            inverse = JSON.parse(localStorage.getItem('escale-rate:' + base + c));
          if (direct?.rate > 0 || inverse?.rate > 0) {
            rate.value = direct?.rate > 0 ? direct.rate : 1 / inverse.rate;
            status.textContent = t('cache') + ' · ' + (direct?.date || inverse?.date || '');
          }
        } catch {}
    };
  root.querySelector('select').onchange = (ev) => travel37(ctx, ev.target.value, page);
  if (page === 1)
    fetch(new URL('../../data/world.json', import.meta.url))
      .then((r) => r.json())
      .then((world) => {
        root.querySelector('#map37').innerHTML = `<svg viewBox="0 0 1080 540">${Object.values(world)
          .map((d) => `<path fill="#bdd5ec" d="${e(d)}"/>`)
          .join('')}${all
          .flatMap((a) => a.notes)
          .map(
            (p) =>
              `<circle cx="${540 + 3 * p.lon}" cy="${270 - 3 * p.lat}" r="7" fill="#1255b5"><title>${coords(p)}</title></circle>`,
          )
          .join('')}</svg>`;
      })
      .catch(() => (status.textContent = t('actionError')));
  function move(i, k) {
    if (k >= 0 && k < stages.length && i !== k) {
      x.stages = reorder(stages, i, k);
      save();
    }
  }
  let dragged;
  root.ondragstart = (ev) => {
    dragged = Number(ev.target.dataset.stage);
    ev.dataTransfer.setData('text/plain', String(dragged));
  };
  root.ondragover = (ev) => ev.preventDefault();
  root.ondrop = (ev) => {
    ev.preventDefault();
    const p = ev.target.closest('[data-stage]');
    if (page === 0 && p && Number.isInteger(dragged)) move(dragged, +p.dataset.stage);
  };
  root.onclick = async (ev) => {
    const a = ev.target.closest('[data-run36]')?.dataset.run36;
    if (!a) return;
    const i = Number(a.match(/\d+$/)?.[0]);
    if (a.startsWith('page')) return show(i);
    if (a === 'new') return ctx.edit('vacations', { type: 'trip' });
    if (a === 'map' || a === 'docs' || a === 'journal') {
      kitPanel({ ...ctx, state: s }, a === 'map' ? 'places' : a, trips.indexOf(v));
      if (a === 'docs' && x.docs?.length) {
        kit.docs.forEach((d, i) => {
          if (!x.docs.includes(d.box.ciphertext.slice(-32)))
            document.querySelector('#unlockDoc' + i).closest('article').hidden = true;
        });
      }
      return;
    }
    if (a === 'print') {
      root.querySelectorAll('details').forEach((d) => (d.open = true));
      return window.print();
    }
    if (a === 'offline') return show(4);
    if (a === 'prepare') {
      x.docs = kit.docs
        .filter((d, i) => root.querySelector('[name=doc' + i + ']').checked)
        .map((d) => d.box.ciphertext.slice(-32));
      save();
      try {
        await flush();
        const el = document.querySelector('#trip37 [role=status]');
        if (el)
          el.textContent = navigator.serviceWorker?.controller
            ? L(
                'Dossier disponible sur cet appareil',
                'Folder available on this device',
                'Carpeta disponible en este dispositivo',
              )
            : L(
                'Dossier enregistré. Vérifiez le cache hors ligne.',
                'Saved. Check offline cache.',
                'Guardado. Comprueba la caché.',
              );
      } catch {
        status.textContent = t('actionError');
      }
      return;
    }
    if (a.startsWith('up')) return move(i, i - 1);
    if (a.startsWith('down')) return move(i, i + 1);
    if (a.startsWith('remove')) stages.splice(i, 1);
    if (a.startsWith('forget')) x.notes.splice(i, 1);
    if (a.startsWith('task')) x.done = x.done.includes(i) ? x.done.filter((n) => n !== i) : [...x.done, i];
    if (a === 'opt') {
      const next = improve(stages);
      if (!confirm(kmTotal + ' → ' + lengthKm(next) + ' km')) return;
      x.stages = next;
    }
    save();
  };
  root.onsubmit = async (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const d = Object.fromEntries(new FormData(ev.target));
    try {
      const p = { name: d.name, date: d.date, lat: +d.lat, lon: +d.lon };
      switch (ev.target.id) {
        case 'stage37':
          stages.push({ ...p, time: d.time });
          stages.sort(sequence);
          break;
        case 'note37':
          x.notes.push({ ...p, photo: d.file.size ? await picture(d.file) : '' });
          x.notes.sort(sequence);
          break;
        case 'fuel37':
          Object.assign(x, { litres: +d.litres, price: +d.price, toll: +d.toll });
          break;
        case 'wallet37':
          Object.assign(x, { cash: +d.cash, fee: +d.fee });
          break;
        case 'bill37': {
          const fee = d.cash ? 0 : x.fee;
          j.ledger.push({
            name: d.name,
            payer: d.payer,
            date: d.date,
            currency: d.currency,
            original: +d.amount,
            rate: +d.rate,
            amount: charge(+d.amount, +d.rate, fee),
            cash37: !!d.cash,
            fee37: fee,
          });
          break;
        }
      }
      save();
    } catch {
      if (root.isConnected && root.closest('dialog')?.open) {
        show(page);
        document.querySelector('#trip37 [role=status]').textContent = t('actionError');
      }
    }
  };
}
