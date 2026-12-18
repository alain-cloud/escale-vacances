import { e, h, t, money, uid } from '../ui.js?v=31';
import { today, add, weekday } from '../modules/dates.js';
import { tr as L, titles, names, readPrefs, orderOf } from './deck36.js';
import { projection, buckets, jobs, previewImport } from '../modules/smart36.js';
import { validate } from '../modules/storage.js';
import { round } from '../modules/allowance.js';

export const btn = (id, label, primary = false) =>
  `<button type="button" class="${primary ? 'primary' : 'secondary'}" data-run36="${e(id)}">${label}</button>`;
export const input = (key, label, value = '', type = 'text', extra = 'required') =>
  `<label>${label}<input type="${type}" name="${key}" value="${e(value)}" ${extra}></label>`;
export const num = (key, label, value = 0, extra = 'required') =>
  input(key, label, value, 'number', 'min="0" step="0.01" ' + extra);
export const select = (key, label, options, value) =>
  `<label>${label}<select name="${key}">${options.map(([k, v]) => `<option value="${e(k)}" ${String(value) === String(k) ? 'selected' : ''}>${e(v)}</option>`).join('')}</select></label>`;
export const check = (key, label, yes = false) =>
  `<label class="tick36"><input type="checkbox" name="${key}" ${yes ? 'checked' : ''}>${label}</label>`;
export const form = (key, body, label = h('save')) =>
  `<form id="${key}" class="fields36">${body}<button class="primary" type="submit">${label}</button></form>`;
export const row = (...values) => '<div class="line36">' + values.join(' ') + '</div>';
export const tab = (headers, rows) =>
  '<div class="scroll36" tabindex="0"><table><thead><tr>' +
  headers.map((x) => '<th>' + x + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows.map((r) => '<tr>' + r.map((x) => '<td>' + x + '</td>').join('') + '</tr>').join('') +
  '</tbody></table></div>';
export function job(job, ...args) {
  if (typeof Worker === 'undefined') return Promise.resolve(jobs[job](...args));
  return new Promise((ok, fail) => {
    const w = new Worker(new URL('../modules/worker36.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => {
      w.terminate();
      data.error ? fail(Error()) : ok(data.result);
    };
    w.onerror = (event) => {
      event.preventDefault();
      w.terminate();
      try {
        ok(jobs[job](...args));
      } catch (err) {
        fail(err);
      }
    };
    w.postMessage({ job, args });
  });
}
const D = () => L('Début', 'Start', 'Inicio'),
  E = () => L('Fin', 'End', 'Fin'),
  M = () => L('Membre', 'Member', 'Miembro'),
  apply = () => L('Appliquer', 'Apply', 'Aplicar');
export function panels(ctx, mode, fragment) {
  const s = ctx.state,
    year = s.year,
    base = today().startsWith(year) ? today() : year + '-01-01',
    plan = (y) => {
      const p = ctx.forYear(y);
      if (p.smart36)
        p.smart36 = { rules: p.smart36.rules, debits: p.smart36.debits, activities: p.smart36.activities };
      return p;
    };
  const smart = s.smart36 || {},
    parents = s.family.filter((x) => x.role === 'parent'),
    members = (ps) => ps.map((p) => [p.id, p.name]);
  const tools = [...document.querySelectorAll('#tools button[data-action]')]
    .filter((x) => !x.dataset.id)
    .map((x) => [x.dataset.action, x.textContent.trim()])
    .filter(([id], i, a) => a.findIndex((x) => x[0] === id) === i);
  const go = (id) => {
    document.querySelector('#dialog').close();
    ctx.go(id);
  };
  const show = (title, body) => {
    ctx.open(
      title,
      '<div class="panel36"><div class="tabs36"></div><div class="body36">' +
        body +
        '</div><p role="alert"></p></div>',
    );
    document.querySelector('#dialog').scrollTop = 0;
  };
  const fail = () =>
    L('Vérifiez les données et les dates.', 'Check the data and dates.', 'Comprueba los datos y las fechas.');
  const toolsList = [
    ...titles()
      .slice(0, 3)
      .map((x, i) => [['space36', 'smart36', 'family36'][i], x]),
    ...['search', 'create-leave', 'create-event', 'new-trip'].map((id, i) => [
      id,
      t(['search', 'newPlan', 'newEvent', 'newTrip'][i]),
    ]),
    ...tools,
  ];
  const pages =
    mode === 1
      ? [
          L('Scénarios', 'Scenarios', 'Escenarios'),
          L('Multiannuel', 'Multi-year', 'Varios años'),
          L('Compteurs', 'Balances', 'Saldos'),
          L('Importer', 'Import', 'Importar'),
          L('Demande', 'Request', 'Solicitud'),
        ]
      : mode === 2
        ? [
            L('Planning', 'Schedule', 'Horario'),
            L('Profils', 'Profiles', 'Perfiles'),
            L('Activités', 'Activities', 'Actividades'),
            L('Partage', 'Sharing', 'Compartir'),
          ]
        : [];
  show(titles()[mode], '');
  const root = document.querySelector('.panel36'),
    find = (q) => root.querySelector(q),
    area = find('.body36');
  let handlers = {},
    generation = 0;
  const set = (html) => {
    area.innerHTML = html;
    find('[role=alert]').textContent = '';
  };
  const draw = async (i) => {
    const token = ++generation;
    handlers = {};
    find('.tabs36').innerHTML = pages.map((x, j) => btn('tab' + j, x, i === j)).join('');
    pages.forEach((_, j) => (handlers['tab' + j] = () => draw(j)));
    set('');
    root.closest('dialog').scrollTop = 0;
    const render = (html) => {
      if (token === generation && root.isConnected) set(html);
    };
    const save = (patch) => {
      if (root.isConnected) ctx.save(patch);
    };
    const store = (patch) => save({ smart36: { ...smart, ...patch } });
    const a = {
      ctx,
      area,
      find,
      handlers,
      render,
      save,
      store,
      s,
      smart,
      parents,
      year,
      plan,
      base,
      members,
      go,
      fragment,
      active: () => token === generation && root.isConnected,
    };
    if (mode === 2) {
      const mod = await import('./family36.js');
      if (token === generation) await mod.family(a, i);
    } else if (mode === 1) await [scenarios, calendar, balances, imports, request][i](a);
    else if (mode === 3) {
      render(
        input(
          'query36',
          L('Chercher une commande', 'Find a command', 'Buscar comando'),
          '',
          'search',
          'autocomplete="off"',
        ) + '<div class="commands36"></div>',
      );
      const search = find('input'),
        list = find('.commands36'),
        fold = (v) =>
          v
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
      search.oninput = () => {
        list.innerHTML = toolsList
          .map(([id, label], j) => {
            handlers['go' + j] = () => go(id);
            return fold(label).includes(fold(search.value)) ? btn('go' + j, e(label)) : '';
          })
          .join('');
      };
      search.oninput();
      search.focus();
      search.onkeydown = (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          list.querySelector('button')?.click();
        }
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          list.querySelector('button')?.focus();
        }
      };
      list.onkeydown = (ev) => {
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
          ev.preventDefault();
          (ev.key === 'ArrowUp'
            ? ev.target.previousElementSibling || search
            : ev.target.nextElementSibling
          )?.focus();
        }
      };
    } else {
      const prefs = readPrefs(ctx.pref),
        order = orderOf(prefs);
      render(
        form(
          'layout36',
          select(
            'density',
            L('Densité', 'Density', 'Densidad'),
            [
              ['comfort', L('Confortable', 'Comfort', 'Cómoda')],
              ['compact', 'Compact'],
              ['immersive', 'Panorama'],
            ],
            ctx.pref('density'),
          ) +
            '<div class="wide36"><h3>Widgets</h3><div id="order36">' +
            order
              .map(
                (i) =>
                  `<div draggable="true" class="line36" data-index="${i}">${check('v' + i, names()[i], prefs.visible?.includes(i))}${check('l' + i, L('Large', 'Wide', 'Ancho'), prefs.large?.includes(i))}${btn('up' + i, '↑')}${btn('down' + i, '↓')}</div>`,
              )
              .join('') +
            '</div><h3>★ ' +
            L('Raccourcis', 'Shortcuts', 'Atajos') +
            '</h3></div>' +
            tools.map(([id, label]) => check('fav' + id, e(label), prefs.fav?.includes(id))).join(''),
        ),
      );
      const box = find('#order36');
      let dragged;
      for (const el of box.children) {
        const n = el.dataset.index;
        el.ondragstart = () => (dragged = el);
        el.ondragover = (ev) => ev.preventDefault();
        el.ondrop = (ev) => {
          ev.preventDefault();
          if (dragged) box.insertBefore(dragged, el);
        };
        handlers['up' + n] = () => {
          if (el.previousElementSibling) box.insertBefore(el, el.previousElementSibling);
        };
        handlers['down' + n] = () => {
          if (el.nextElementSibling) box.insertBefore(el.nextElementSibling, el);
        };
      }
      handlers.layout36 = (d) => {
        ctx.pref(
          'deck36',
          JSON.stringify({
            order: [...box.children].map((x) => +x.dataset.index),
            visible: order.filter((i) => d['v' + i]),
            large: order.filter((i) => d['l' + i]),
            fav: tools.filter(([id]) => d['fav' + id]).map(([id]) => id),
          }),
        );
        ctx.pref('density', d.density);
        ctx.paint();
        root.closest('dialog').close();
      };
    }
  };
  async function run(fn, d, el) {
    try {
      if (fn) {
        find('[role=alert]').textContent = '';
        await fn(d, el);
      }
    } catch {
      if (root.isConnected) find('[role=alert]').textContent = fail();
    }
  }
  root.onclick = (ev) => {
    const el = ev.target.closest('[data-run36]');
    if (el) run(handlers[el.dataset.run36], null, el);
  };
  root.onsubmit = (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    run(handlers[ev.target.id], Object.fromEntries(new FormData(ev.target)), ev.target);
  };
  run(() => draw(fragment ? 3 : 0));
}

async function scenarios({ s, plan, year, render, parents, handlers, find, base, save, active }) {
  const versions = [
    {
      name: L('Actuel', 'Current', 'Actual'),
      vacations: s.vacations,
      family: s.family,
      reserve: s.annual?.[year]?.reserve ?? 0,
    },
  ];
  let current = 0;
  let revision = 0;
  const view = async () => {
    const req = ++revision;
    const v = versions[current],
      vac = v.vacations;
    const metrics = await Promise.all(
      versions.map((x) => job('scenario', { ...plan(year), vacations: x.vacations, family: x.family })),
    );
    if (req !== revision || !active()) return;
    const labels = [
      L('Jours débités', 'Charged days', 'Días usados'),
      L('Repos prévu', 'Leave span', 'Descanso'),
      L('Budget', 'Budget', 'Presupuesto'),
      'Score / 100',
      L('Garde manquante', 'Care gaps', 'Sin cuidado'),
      L('Alertes', 'Alerts', 'Alertas'),
      L('Solde après réserve', 'After reserve', 'Tras reserva'),
    ];
    render(
      '<p>' +
        L(
          'Travaillez sur des copies du planning. Seule la validation modifie le calendrier.',
          'Edit copies of your plan. Only confirmation changes the calendar.',
          'Edita copias del plan. Solo la confirmación cambia el calendario.',
        ) +
        '</p>' +
        tab(
          ['', ...versions.map((x) => e(x.name))],
          labels.map((label, j) => [
            label,
            ...metrics.map(
              (m, k) =>
                [
                  m.used,
                  m.rest,
                  money(m.budget),
                  m.score ?? '—',
                  m.gaps,
                  m.alerts,
                  m.remaining.map((n) => round(n - versions[k].reserve)).join(' / '),
                ][j],
            ),
          ]),
        ) +
        row(
          ...versions.map((x, k) => btn('v' + k, e(x.name), current === k)),
          versions.length < 5 ? btn('clone', L('+ Variante', '+ Variant', '+ Variante')) : '',
        ) +
        (current
          ? form(
              'scenario36',
              input('name', L('Nom', 'Name', 'Nombre'), v.name) +
                input(
                  'reserve',
                  L('Réserve par parent', 'Reserve per parent', 'Reserva por adulto'),
                  v.reserve,
                  'number',
                  'min="0" required',
                ) +
                v.family
                  .filter((p) => p.role === 'parent')
                  .map(
                    (p, i) =>
                      '<fieldset><legend>' +
                      e(p.name) +
                      '</legend>' +
                      (p.rotation
                        ? e(p.rotation)
                        : [1, 2, 3, 4, 5]
                            .map((n) =>
                              check(
                                'w' + i + n,
                                new Intl.DateTimeFormat(document.documentElement.lang, {
                                  weekday: 'short',
                                }).format(new Date(2027, 0, 3 + n)),
                                (p.workdays || [1, 2, 3, 4, 5]).includes(n),
                              ),
                            )
                            .join('')) +
                      '</fieldset>',
                  )
                  .join(''),
              L('Recalculer', 'Recalculate', 'Recalcular'),
            ) +
            vac
              .map((x, i) =>
                row(
                  e(x.title) + ' · ' + x.start + ' → ' + x.end,
                  btn('edit' + i, h('edit')),
                  btn('remove' + i, '×'),
                ),
              )
              .join('') +
            '<div id="edit36"></div>' +
            row(
              btn('new', h('newPlan')),
              btn('apply', L('Valider la variante', 'Confirm variant', 'Confirmar variante'), true),
            )
          : ''),
    );
    versions.forEach(
      (x, i) =>
        (handlers['v' + i] = () => {
          current = i;
          return view();
        }),
    );
    handlers.clone = () => {
      current = versions.length;
      versions.push({ ...structuredClone(v), name: String.fromCharCode(64 + current) });
      return view();
    };
    handlers.scenario36 = (d) => {
      v.name = d.name;
      v.reserve = +d.reserve;
      v.family
        .filter((p) => p.role === 'parent')
        .forEach((p, i) => {
          if (!p.rotation) p.workdays = [1, 2, 3, 4, 5].filter((n) => d['w' + i + n]);
        });
      return view();
    };
    const edit = (x, i) => {
      const el = find('#edit36');
      el.innerHTML = form(
        'period36',
        input('title', L('Titre', 'Title', 'Título'), x.title) +
          input('start', D(), x.start, 'date') +
          input('end', E(), x.end, 'date') +
          select(
            'type',
            'Type',
            ['cp', 'rtt', 'trip', 'remote', 'activity'].map((k) => [k, k.toUpperCase()]),
            x.type,
          ) +
          num('cost', L('Autres frais', 'Other costs', 'Otros gastos'), x.budget?.otherCost || 0) +
          s.family.map((p, j) => check('m' + j, e(p.name), x.members.includes(p.id))).join(''),
      );
      el.scrollIntoView({ block: 'nearest' });
      handlers.period36 = (d) => {
        const item = {
          ...x,
          title: d.title,
          type: d.type,
          start: d.start,
          end: d.end,
          budget: { ...x.budget, otherCost: +d.cost },
          members: s.family.filter((p, j) => d['m' + j]).map((p) => p.id),
        };
        if (item.travel)
          for (const k of ['stops', 'bookings'])
            item.travel[k] = x.travel[k].map((a) => ({
              ...a,
              when: add(a.when, (Date.parse(item.start) - Date.parse(x.start)) / 864e5),
            }));
        const copy = vac.slice();
        copy[i] = item;
        validate({ ...s, vacations: copy });
        v.vacations = copy;
        return view();
      };
    };
    handlers.new = () =>
      edit(
        { id: uid(), title: '', type: 'cp', start: base, end: base, members: parents.map((x) => x.id) },
        vac.length,
      );
    vac.forEach((x, i) => {
      handlers['edit' + i] = () => edit(structuredClone(x), i);
      handlers['remove' + i] = () => {
        vac.splice(i, 1);
        return view();
      };
    });
    handlers.apply = () => {
      if (
        confirm(
          L(
            'Appliquer cette variante au planning ?',
            'Apply this variant to your plan?',
            '¿Aplicar esta variante?',
          ),
        )
      )
        save({
          vacations: vac,
          family: v.family,
          annual: {
            ...s.annual,
            [year]: {
              cap: null,
              daily: 0,
              priority: false,
              care: false,
              summer: false,
              ...s.annual?.[year],
              reserve: Math.ceil(v.reserve),
            },
          },
        });
    };
  };
  await view();
}

function calendar({ plan, year, render, handlers, find, ctx }) {
  render(
    form(
      'range36',
      input('start', D(), year + '-01', 'month', 'required min="1900-01" max="2199-12"') +
        select(
          'count',
          h('monthly'),
          [12, 18, 24, 36].map((n) => [n, n]),
        ),
      L('Afficher', 'Show', 'Mostrar'),
    ) + '<div id="months36"></div>',
  );
  let token = 0;
  handlers.range36 = async (d) => {
    const y = +d.start.slice(0, 4),
      last = y + Math.floor((+d.start.slice(5, 7) - 2 + +d.count) / 12);
    if (last > 2199) throw Error();
    const key = ++token,
      out = find('#months36');
    out.textContent = h('loading');
    const months = await job(
      'multi',
      Array.from({ length: last - y + 1 }, (_, i) => plan(y + i)),
      d.start,
      +d.count,
    );
    if (key !== token) return;
    out.innerHTML = months
      .map(
        ({ key, days, partial }) =>
          `<article><strong>${new Intl.DateTimeFormat(document.documentElement.lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(key + '-01'))}</strong>${partial ? ' · ' + L('Données partielles', 'Partial data', 'Datos parciales') : ''}<div class="grid36">${Array.from({ length: 7 }, (_, i) => '<small>' + new Intl.DateTimeFormat(document.documentElement.lang, { weekday: 'narrow' }).format(new Date(2027, 0, 4 + i)) + '</small>').join('')}${days.map(([day, kind, note], i) => `<button type="button" data-pick36="${day}" class="${kind}" title="${e(note)}" aria-label="${day} ${e(note)}" ${i ? '' : 'style="grid-column:' + (((weekday(day) + 6) % 7) + 1) + '"'}>${+day.slice(-2)}</button>`).join('')}</div></article>`,
      )
      .join('');
    out.onclick = (ev) => {
      const day = ev.target.dataset.pick36;
      if (day) ctx.edit('vacations', { start: day, end: day });
    };
  };
  return handlers.range36({ start: year + '-01', count: 12 });
}

function balances({ s, plan, year, render, parents, handlers, find, base, save, members, smart }) {
  if (!parents.length) return render(h('family'));
  const rules = smart.rules || [],
    debits = smart.debits || [],
    who = select('member', M(), members(parents));
  render(
    form(
      'project36',
      who +
        input(
          'date',
          L('Projection au', 'As of', 'Fecha'),
          base,
          'date',
          'required min="1900-01-01" max="2199-12-31"',
        ),
      L('Calculer', 'Calculate', 'Calcular'),
    ) + '<div id="ledger36"></div>',
  );
  handlers.project36 = ({ member, date }) => {
    const y = +date.slice(0, 4),
      p = parents.find((x) => x.id === member),
      amounts = projection({ ...plan(y), smart36: smart }, p, date);
    const expiry = L('Expiration', 'Expiry', 'Caducidad'),
      used = L('Utilisés', 'Used', 'Usados'),
      left = L('Solde', 'Left', 'Saldo'),
      carry = L('Report', 'Carry', 'Traspaso');
    const list = debits.filter((x) => x.member === member && x.day.startsWith(y));
    find('#ledger36').innerHTML =
      '<p>' +
      L(
        'En jours · REC = récupération · CET = compte épargne-temps',
        'Days · REC = time off in lieu · CET = time savings',
        'Días · REC = compensación · CET = ahorro de tiempo',
      ) +
      '</p>' +
      tab(
        ['', L('Acquis', 'Earned', 'Acumulados'), used, left, expiry],
        amounts.map((a, i) => [
          btn('rule' + i, a.type),
          a.earned,
          a.used,
          a.left,
          (a.late || a.lost || (a.left > 0 && a.expiry <= add(date, 90)) ? '⚠ ' : '') +
            a.expiry +
            (a.lost ? ' (−' + a.lost + ')' : ''),
        ]),
      ) +
      '<div id="rule36"></div><h3>' +
      L('Débit complémentaire', 'Additional debit', 'Débito adicional') +
      '</h3>' +
      form(
        'debit36',
        select(
          'type',
          'Type',
          buckets.map((k) => [k, k]),
        ) +
          input('day', 'Date', date, 'date') +
          num('hours', L('Heures', 'Hours', 'Horas'), (p.hours36 || 7) / 2, 'required min="0.01"') +
          input(
            'status',
            L('Statut libre', 'Custom status', 'Estado libre'),
            L('Validé', 'Approved', 'Aprobado'),
          ),
      ) +
      list
        .map((x, i) =>
          row(e(x.type + ' · ' + x.day + ' · ' + x.hours + ' h · ' + x.status), btn('drop' + i, '×')),
        )
        .join('');
    list.forEach(
      (x, i) =>
        (handlers['drop' + i] = () => save({ smart36: { ...smart, debits: debits.filter((d) => d !== x) } })),
    );
    handlers.debit36 = (d) => {
      if (!(+d.hours > 0 && +d.hours <= (p.hours36 || 7)) || !d.day.startsWith(y)) throw Error();
      save({ smart36: { ...smart, debits: [...debits, { ...d, hours: +d.hours, member }] } });
    };
    const show = (a) => {
      find('#rule36').innerHTML =
        '<h3>' +
        a.type +
        ' · ' +
        y +
        '</h3>' +
        form(
          'ruleForm36',
          num('max', L('Plafond annuel', 'Annual entitlement', 'Máximo anual'), a.max) +
            num(
              'rate',
              L('Par mois (vide = immédiat)', 'Monthly (blank = upfront)', 'Mensual (vacío = inmediato)'),
              a.rate ?? '',
              '',
            ) +
            num('carry', carry, a.carry) +
            input('expiry', expiry, a.expiry, 'date') +
            num('hours', L('Heures par jour', 'Hours per day', 'Horas por día'), p.hours36 || 7),
        );
      handlers.ruleForm36 = (d) => {
        if (!d.expiry.startsWith(y) || +d.hours <= 0 || +d.hours > 24) throw Error();
        const rule = {
          member,
          type: a.type,
          year: y,
          max: +d.max,
          rate: d.rate === '' ? null : +d.rate,
          carry: +d.carry,
          expiry: d.expiry,
        };
        const person = { ...p, hours36: +d.hours };
        save({
          family: s.family.map((x) => (x === p ? person : x)),
          smart36: {
            ...smart,
            rules: [...rules.filter((x) => x.member !== member || x.year !== y || x.type !== a.type), rule],
          },
        });
      };
    };
    amounts.forEach((x, i) => (handlers['rule' + i] = () => show(x)));
    show(amounts[0]);
  };
  handlers.project36({ member: parents[0].id, date: base });
}
function imports({ s, render, handlers, find, save }) {
  const preview = L('Prévisualiser', 'Preview', 'Vista previa');
  render(
    '<p>' +
      L(
        'ICS et CSV → Événements. Dates uniquement. Les récurrences ICS ne sont pas développées.',
        'ICS and CSV → Events. Dates only. ICS recurrence rules are not expanded.',
        'ICS y CSV → Eventos. Solo fechas, sin expansión de recurrencias.',
      ) +
      '</p>' +
      form(
        'file36',
        input('file', 'ICS / CSV', '', 'file', 'required accept=".ics,.csv,text/calendar,text/csv"'),
        preview,
      ) +
      '<div id="columns36"></div><div id="rows36"></div>',
  );
  handlers.file36 = async ({ file }) => {
    if (file.size > 2e6) throw Error();
    const parsed = await job('parseCalendar', await file.text());
    if (parsed.records.length > 2500 || !parsed.records.length || parsed.headers.length > 100) throw Error();
    const cols = [[-1, '—'], ...parsed.headers.map((v, i) => [i, v])];
    find('#columns36').innerHTML = parsed.ics
      ? ''
      : form(
          'map36',
          [L('Titre', 'Title', 'Título'), D(), E()]
            .map((x, i) => select('c' + i, x, cols, parsed.map[i]))
            .join(''),
          preview,
        );
    const show = () => {
      const rows = previewImport(parsed, s.events, file.name);
      find('#rows36').innerHTML = form(
        'merge36',
        '<div class="wide36">' +
          e(file.name) +
          ' · ' +
          rows.filter((r) => !r.invalid && !r.duplicate).length +
          ' / ' +
          rows.length +
          rows
            .map(({ item: x, invalid, duplicate }, i) => {
              const label = e([x.title, x.start, x.end].join(' · '));
              return invalid || duplicate
                ? '<p>' +
                    label +
                    ' · ' +
                    (invalid
                      ? L('Invalide', 'Invalid', 'Inválido')
                      : L('Doublon', 'Duplicate', 'Duplicado')) +
                    '</p>'
                : check('r' + i, label, true);
            })
            .join('') +
          '</div>',
        apply(),
      );
      handlers.merge36 = (d) => {
        const added = rows.flatMap((r, i) =>
          d['r' + i] && !r.invalid && !r.duplicate ? [{ ...r.item, id: uid() }] : [],
        );
        if (!added.length) throw Error();
        save({ events: [...s.events, ...added] });
      };
    };
    handlers.map36 = (d) => {
      parsed.map = [+d.c0, +d.c1, +d.c2];
      show();
    };
    show();
  };
}
function request({ s, render, handlers, find, base }) {
  const langs = [
    ['fr', 'Français'],
    ['en', 'English'],
    ['es', 'Español'],
  ];
  render(
    form(
      'letter36',
      select('item', h('vacations'), [[-1, '—'], ...s.vacations.map((v, i) => [i, v.title])]) +
        input('start', D(), base, 'date') +
        input('end', E(), base, 'date') +
        input('name', L('Signature', 'Signature', 'Firma'), s.family[0]?.name || '') +
        select('lang', L('Langue', 'Language', 'Idioma'), langs, document.documentElement.lang) +
        select('tone', L('Modèle', 'Template', 'Modelo'), [
          [0, L('Formel', 'Formal', 'Formal')],
          [1, L('Court', 'Short', 'Breve')],
        ]),
      L('Rédiger', 'Generate', 'Redactar'),
    ) + '<div id="copy36"></div>',
  );
  find('select').onchange = (ev) => {
    const x = s.vacations[+ev.target.value];
    if (x) for (const k of ['start', 'end']) find('[name=' + k + ']').value = x[k];
  };
  handlers.letter36 = ({ lang, tone, name, start, end }) => {
    if (start > end) throw Error();
    const fmt = (d) =>
        new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(d)),
      a = fmt(start),
      b = fmt(end);
    const texts = {
      fr: [
        'Bonjour,\n\nJe souhaiterais poser des congés du ' +
          a +
          ' au ' +
          b +
          ' inclus, sous réserve de votre validation.\n\nMerci par avance pour votre retour.',
        'Bonjour,\nPuis-je poser des congés du ' + a + ' au ' + b + ' inclus ? Merci !',
      ],
      en: [
        'Hello,\n\nI would like to request leave from ' +
          a +
          ' through ' +
          b +
          ', inclusive.\n\nThank you for considering my request.',
        'Hi,\nCould I take leave from ' + a + ' through ' + b + '? Thanks!',
      ],
      es: [
        'Buenos días,\n\nQuisiera solicitar vacaciones del ' +
          a +
          ' al ' +
          b +
          ', ambos incluidos.\n\nGracias por su respuesta.',
        'Hola,\n¿Puedo tomar vacaciones del ' + a + ' al ' + b + '? ¡Gracias!',
      ],
    };
    find('#copy36').innerHTML =
      '<textarea rows="8" aria-label="Message">' +
      e(texts[lang][tone] + '\n\n' + name) +
      '</textarea>' +
      btn('copy', L('Copier', 'Copy', 'Copiar'));
    handlers.copy = async (_, el) => {
      const text = find('textarea');
      text.select();
      await navigator.clipboard.writeText(text.value);
      el.textContent = '✓';
    };
  };
}
