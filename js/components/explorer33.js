import { tr, btn, form, select, row, field } from './hub33.js';
import { e, h, t, money } from '../ui.js?v=31';
import { compare } from '../modules/planner33.js';
import { add, today } from '../modules/dates.js';
import { globe } from './globe33.js';

const number = (k, l, v, max = 1000000) => field(k, l, v, 'number', `min="1" max="${max}"`);
const dateLabel = () => tr('Départ', 'Departure', 'Salida');
const text = (name, title) => field(name, title, '', 'text', 'maxlength="90" pattern=".*\\S.*"');
const city = (x) => x.name + ' · ' + x.country;
const roundTrip = () => tr('Aller-retour', 'Round trip', 'Ida y vuelta');
const packLabel = () => tr('Valise', 'Packing', 'Equipaje');
const wishes = () => tr('Mes envies', 'Wish list', 'Mis deseos');
const remove = (i) => btn('forget:' + i, h('remove'));
let catalog;
export async function render({ ctx, state, studio, root, persist, actions, forms, signal, error, active }) {
  const places = (catalog ??= await (
    await fetch(new URL('../../data/destinations.json', import.meta.url))
  ).json());
  if (!active()) return;
  studio.daily ??= {};
  const dests = places.map((x, i) => [i, city(x)]);
  const sea = tr('Mer', 'Sea', 'Playa'),
    snow = tr('Neige', 'Snow', 'Nieve'),
    cityStyle = tr('Ville', 'City', 'Ciudad');
  const styles = [
    ['any', tr('Tous', 'Any', 'Todos')],
    ['sea', sea],
    ['snow', snow],
    ['city', cityStyle],
  ];
  const currency = state.currency ?? 'EUR';
  const origin = tr('Origine', 'Origin', 'Origen'),
    budget = tr('Budget total', 'Total budget', 'Presupuesto total');
  const people = tr('Voyageurs', 'Travellers', 'Viajeros');
  const visited = new Set(state.kit?.places.filter((x) => x.visited).map((x) => x.country));
  const trips = state.vacations.filter(
    (v) => v.type === 'trip' && v.status !== 'rejected' && v.end >= today(),
  );
  const normalize = (name) =>
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  const planned = places.filter((p) =>
    trips.some((v) =>
      normalize(v.travel?.destination || v.title)
        .split(/[,;·]/)
        .some((name) => name.trim() === normalize(p.name)),
    ),
  );
  const named = [...visited];
  const key = tr('Vacances à venir', 'Upcoming trips', 'Próximos viajes');
  root.innerHTML = `<div class="explorer33"><div>
 <canvas width="380" height="380" tabindex="0" aria-label="${tr('Globe, flèches pour tourner', 'Globe, use arrows to rotate', 'Globo, usa las flechas')}" id="globe33"></canvas>
 <div class="quickline">${btn('left', '←')}${btn('right', '→')}${btn('zoomIn', '+')}${btn('zoomOut', '−')}</div>
 <small>${tr('Glisser pour tourner. Touchez pour épingler.', 'Drag to rotate. Tap to pin.', 'Arrastra para girar. Toca para marcar.')}</small>
 <p>🟡 ${h('visited')} · ${e(named.join(', ') || '—')}<br>🟣 ${key} · ${e(trips.map((x) => x.travel?.destination || x.title).join(', ') || '—')}</p>
 <button class="secondary" data-action="kit29">${h('places')}</button>
 </div><div>
 <form id="filters32">
 <div class="grid29">${select('from', origin, dests, 0)}${select('to', h('destination'), dests, 3)}
 ${field('date', dateLabel(), add(today(), 30), 'date', 'min="1900-01-01" max="2199-12-01"')}
 ${number('days', tr('Jours', 'Days', 'Días'), 7, 31)}${number('people', people, state.family.length || 1, 50)}
 ${field('budget', budget, 3500)}
 ${select('style', tr('Ambiance', 'Style', 'Estilo'), styles, 'any')}
 ${select(
   'climate',
   tr('Température moyenne', 'Mean temperature', 'Temperatura media'),
   [
     ['any', '—'],
     ['warm', '≥ 20 °C'],
     ['mild', '10–20 °C'],
     ['cold', '< 10 °C'],
   ],
   'any',
 )}
 ${select(
   'mode',
   h('transport'),
   [
     ['car', tr('Voiture', 'Car', 'Coche')],
     ['train', tr('Train', 'Train', 'Tren')],
     ['plane', tr('Avion', 'Plane', 'Avión')],
   ],
   'train',
 )}
 ${field('fare', tr('Billet A/R par personne', 'Return fare per person', 'Billete por persona ida y vuelta'), 120)}</div>
 <details><summary>${tr('Trajets, coûts et carbone', 'Routes, costs and carbon', 'Trayectos, gastos y carbono')}</summary>
 <p>${tr('Estimations, sans itinéraire réel. Les liaisons terrestres ne sont pas vérifiées. Distance directe × détour ou saisie manuelle. Facteurs indicatifs modifiables.', 'Estimates only. Land routes not verified. Straight-line distance × detour or manual entry. Editable illustrative factors.', 'Estimaciones sin comprobar rutas terrestres. Distancia directa × desvío o entrada manual. Factores orientativos editables.')}</p>
 <div class="grid29">
 ${field('detour', tr('Détour', 'Detour', 'Desvío'), 1.25, 'number', 'min="1" max="10" step=".01"')}
 ${field('km', roundTrip() + ' km (0 = auto)', 0)}
 ${field('litres', 'L / 100 km', 6.5)}${field('price', currency + ' / L', 1.8)}
 ${field('extras', tr('Péages et parking', 'Tolls and parking', 'Peajes y aparcamiento'), 0)}
 ${field('car', '🚘 g CO₂e/km', 228)}${field('train', '🚄 g CO₂e/km/pers.', 2.9)}${field('plane', '✈ g CO₂e/km/pers.', 230)}
 </div></details>
 <div class="quickline"><button class="primary">${tr('Comparer', 'Compare', 'Comparar')}</button>${btn('surprise', tr('Voyage surprise', 'Surprise me', 'Viaje sorpresa'))}</div></form></div></div>
 <div id="compare32" aria-live="polite"></div>
 <details id="wishlist32"><summary>${wishes()}</summary>${form(
   'custom32',
   text('label', h('destination')) +
     select(
       'priority',
       tr('Priorité', 'Priority', 'Prioridad'),
       [
         [1, '1 ★★★'],
         [2, '2 ★★'],
         [3, '3 ★'],
       ],
       '1',
     ) +
     field('target', budget, 0),
 )}<div id="wishes32"></div></details>
 <details id="pin32"><summary>${tr('Carte hors ligne · lieux enregistrés', 'Offline map · saved places', 'Mapa sin conexión · lugares guardados')}</summary>
 ${form('marker32', text('label', h('name')) + field('lat', 'Latitude', places[3].lat, 'number', 'min="-90" max="90" step="any"') + field('lon', 'Longitude', places[3].lon, 'number', 'min="-180" max="180" step="any"'))}
 <div id="markers32"></div></details>
 <details id="packing32"><summary>${packLabel()}</summary><div id="pack32"></div></details>`;
  const $ = (s) => root.querySelector(s),
    filters = $('#filters32');
  const cfg = () =>
    Object.fromEntries(
      [...new FormData(filters)].map(([k, v]) => [
        k,
        ['date', 'style', 'mode', 'climate'].includes(k) ? v : +v,
      ]),
    );
  const map = await globe(
    $('#globe33'),
    visited,
    (lat, lon) => {
      $('#pin32').open = true;
      const m = $('#marker32').elements;
      m.lat.value = lat.toFixed(5);
      m.lon.value = lon.toFixed(5);
      m.label.focus();
    },
    signal,
  );
  if (!active()) return;
  actions.left = () => map.pan(-30, 0);
  actions.right = () => map.pan(30, 0);
  actions.zoomIn = () => map.zoom(1.6);
  actions.zoomOut = () => map.zoom(1 / 1.6);
  const focus = (p) =>
    map.show(p, [
      ...planned.map((x) => ({ ...x, color: '#7635d4' })),
      ...studio.pins.map((x) => ({ ...x, color: '#00a89a' })),
      { ...p, color: '#fb5538', main: true },
    ]);
  const list = () => {
    $('#markers32').innerHTML =
      studio.pins
        .map((x, i) => row(btn('showPin:' + i, e(x.name)), btn('dropPin:' + i, h('remove'))))
        .join('') || '—';
    $('#wishes32').innerHTML =
      studio.wishes
        .map((x, i) =>
          row(btn('wish:' + i, `${x.priority} · ${e(x.name)}`), money(x.target) + ' ' + remove(i)),
        )
        .join('') || '—';
    $('#pack32').innerHTML =
      studio.pack
        .map(
          (x, i) =>
            `<label class="line33"><input type="checkbox" data-bag33="${i}" ${x.done ? 'checked' : ''}> ${e(x.label)}</label>`,
        )
        .join('') || '—';
  };
  forms.marker32 = (d) => {
    const pin = { name: d.label.trim(), lat: +d.lat, lon: +d.lon };
    studio.pins.push(pin);
    persist();
    list();
    focus(pin);
    $('#marker32').reset();
  };
  actions.showPin = (i) => {
    focus(studio.pins[i]);
    $('#globe33').scrollIntoView({ block: 'center' });
  };
  actions.dropPin = (i) => {
    studio.pins.splice(i, 1);
    persist();
    list();
    focus(places[cfg().to]);
  };
  forms.custom32 = (d) => {
    const name = d.label.trim();
    studio.wishes = studio.wishes.filter((x) => normalize(x.name) !== normalize(name));
    studio.wishes.push({ name, priority: +d.priority, target: +d.target });
    studio.wishes.sort((a, b) => a.priority - b.priority);
    persist();
    list();
    $('#custom32').reset();
  };
  actions.forget = (i) => {
    studio.wishes.splice(i, 1);
    persist();
    list();
  };
  actions.wish = (i) => {
    const n = places.findIndex((x) => normalize(x.name) === normalize(studio.wishes[i].name));
    if (n >= 0) {
      filters.elements.budget.value = studio.wishes[i].target;
      choose(n);
    } else {
      const fields = $('#custom32').elements;
      fields.label.value = studio.wishes[i].name;
      fields.priority.value = studio.wishes[i].priority;
      fields.target.value = studio.wishes[i].target;
      fields.label.focus();
    }
  };
  $('#pack32').onchange = (ev) => {
    studio.pack[+ev.target.dataset.bag33].done = ev.target.checked;
    persist();
  };
  const choose = (i) => {
    filters.elements.to.value = i;
    filters.requestSubmit();
    $('#compare32').scrollIntoView({ block: 'start' });
  };
  actions.city = (i) => choose(i);
  const refresh = (surprise = false) => {
    if (!filters.reportValidity()) return;
    const c = cfg();
    const candidates = places.map((x, i) => {
      const daily = studio.daily[x.name] ?? x.daily;
      return { ...x, i, daily, ...compare({ ...x, daily }, places[c.from], c) };
    });
    const allowed = candidates
      .filter(
        (x) =>
          x.i !== c.from &&
          x.cost <= c.budget &&
          (c.style === 'any' || x.style === c.style) &&
          (c.climate === 'any' ||
            (c.climate === 'warm'
              ? x.temp >= 20
              : c.climate === 'cold'
                ? x.temp < 10
                : x.temp >= 10 && x.temp < 20)),
      )
      .sort((a, b) => a.cost - b.cost);
    if (surprise) {
      if (!allowed.length)
        return error(
          tr(
            'Aucun résultat dans ces limites.',
            'No matches within these limits.',
            'Sin resultados con esos límites.',
          ),
        );
      c.to = allowed[Math.floor(Math.random() * allowed.length)].i;
      filters.elements.to.value = c.to;
    }
    const p = candidates[c.to];
    focus(p);
    error('');
    if (p.cost > c.budget) error(t('overBudget') + ' · ' + money(p.cost - c.budget));
    const marker = $('#marker32').elements;
    marker.lat.value = p.lat;
    marker.lon.value = p.lon;
    const wish = studio.wishes.find((x) => x.name === p.name);
    const daysLabel = tr(
      'Tarif journalier par personne',
      'Daily cost per person',
      'Coste diario por persona',
    );
    const end = add(c.date, c.days - 1);
    $('#compare32').innerHTML =
      `<div class="cards33"><article><small>${c.date} → ${end}</small><strong>${city(p)} · ${money(p.cost)}</strong>
  ${row(roundTrip() + ' · ' + tr('direct', 'direct', 'directo'), p.km + ' km')}
  ${row(tr('Route estimée', 'Estimated road trip', 'Ruta estimada'), p.route + ' km · ' + p.fuel + ' L · ' + money(p.fuel * c.price))}
  ${row('kg CO₂e · ' + people, '🚘 ' + p.co2[0] + ' · 🚄 ' + p.co2[1] + ' · ✈ ' + p.co2[2])}
  <p>${tr('Hypothèses modifiables, pas des devis.', 'Editable assumptions, not live quotes.', 'Supuestos editables, no son ofertas.')}</p>
  ${form('daily32', field('cost', daysLabel, p.daily))}
  <div class="quickline">${btn('pack', packLabel(), true)}${btn('draft32', h('newTrip'))}</div>
  </article><article><b>${tr('Quand partir ?', 'When to go', 'Cuándo viajar')} · ${city(p)}</b>
  <div class="climate33">${places[p.i].temp.map((v, m) => `<button class="secondary" data-do="season:${m}" aria-pressed="${m === +c.date.slice(5, 7) - 1}">${new Intl.DateTimeFormat(document.documentElement.lang, { month: 'short' }).format(new Date(2027, m, 15))}<b>${v}°C</b>${places[p.i].rain[m]} mm/j</button>`).join('')}</div>
  <small>NASA POWER · MERRA-2 · ${p.period} · ${tr('Moyennes, pas de prévisions', 'Averages, not forecasts', 'Promedios, no pronósticos')}</small></article></div>
  ${form(
    'wish32',
    select(
      'priority',
      wishes() + ' · ' + tr('priorité', 'priority', 'prioridad'),
      [
        [1, '1 ★★★'],
        [2, '2 ★★'],
        [3, '3 ★'],
      ],
      wish?.priority ?? 1,
    ) + field('target', budget, wish?.target ?? p.cost),
  )}
  <details open><summary>${tr('Comparaison · résultats dans le budget', 'Comparison · within budget', 'Comparación · dentro del presupuesto')} (${allowed.length})</summary>
  <small>${roundTrip()} · °C · mm/${tr('j', 'day', 'día')} · Δ h · ${currency}</small>
  ${allowed.map((x) => row(btn('city:' + x.i, x.name), `${x.km} km · ${x.temp}°C · ${x.rain} mm · ${x.hours > 0 ? '+' : ''}${x.hours} h · ${money(x.cost)}`)).join('') || '—'}</details>`;
    actions.season = (m) => {
      filters.elements.date.value = c.date.slice(0, 5) + String(m + 1).padStart(2, '0') + '-01';
      refresh();
    };
    forms.daily32 = (d) => {
      studio.daily[p.name] = +d.cost;
      persist();
      refresh();
    };
    forms.wish32 = (d) => {
      studio.wishes = studio.wishes.filter((x) => x.name !== p.name);
      studio.wishes.push({ name: p.name, priority: +d.priority, target: +d.target });
      studio.wishes.sort((a, b) => a.priority - b.priority);
      persist();
      list();
      $('#wishlist32').open = true;
      $('#wishlist32').scrollIntoView();
    };
    actions.draft32 = () =>
      ctx.edit('vacations', {
        type: 'trip',
        title: p.name,
        start: c.date,
        end,
        budget: {
          otherCost: +(p.daily * c.people * c.days).toFixed(2),
          transport: +Math.max(0, p.cost - p.daily * c.people * c.days).toFixed(2),
        },
        travel: { destination: p.name },
      });
    actions.pack = () => {
      if (
        studio.pack.length &&
        !confirm(tr('Remplacer la valise ?', 'Replace packing list?', '¿Cambiar la lista?'))
      )
        return;
      const items = [p.name + ' · ' + c.date + ' · ' + tr('Réservations', 'Bookings', 'Reservas')];
      for (let i = 0; i < c.people; i++) {
        const name = state.family[i]?.name || '#' + (i + 1);
        const clothes = [
          tr('Identité', 'ID', 'Identidad'),
          Math.min(c.days, 7) + ' × ' + tr('tenue', 'outfit', 'ropa'),
          p.temp < 12 ? tr('Veste chaude', 'Warm jacket', 'Abrigo') : tr('Chapeau', 'Sun hat', 'Sombrero'),
        ];
        if (p.rain > 1) clothes.push(tr('Imperméable', 'Raincoat', 'Impermeable'));
        if (p.style === 'sea') clothes.push(tr('Maillot', 'Swimsuit', 'Bañador'));
        if (p.style === 'snow')
          clothes.push(tr('Chaussures de montagne', 'Mountain boots', 'Botas de montaña'));
        if (state.family[i]?.role === 'child') clothes.push(tr('Jeux', 'Games', 'Juegos'));
        items.push(...clothes.map((x) => name.slice(0, 120) + ' · ' + x));
      }
      studio.pack = items.map((label) => ({ label, done: false }));
      persist();
      list();
      $('#packing32').open = true;
      $('#packing32').scrollIntoView();
    };
  };
  forms.filters32 = () => refresh();
  actions.surprise = () => refresh(true);
  filters.onchange = () => {
    if (filters.checkValidity()) refresh();
  };
  list();
  refresh();
}
