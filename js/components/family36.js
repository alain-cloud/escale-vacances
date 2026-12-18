import { e, h, money, uid } from '../ui.js?v=31';
import { tr as L } from './deck36.js';
import { form, input, num, btn, row, tab, select, check, job } from './panels36.js';
import { add, valid } from '../modules/dates.js';
import { publicEvents, changes, mergeRows } from '../modules/smart36.js';
import { pack, unpack } from '../modules/vault.js';
import { validate } from '../modules/storage.js';

export async function family(a, i) {
  const { ctx, handlers, render, save, store, s, smart, parents, year, plan, base, members, go, find } = a;
  const kids = s.family.filter((x) => x.role === 'child'),
    all = [...parents, ...kids],
    people = members(all),
    member = L('Membre', 'Member', 'Miembro'),
    title = L('Titre', 'Title', 'Título'),
    start = L('Du', 'From', 'Desde'),
    end = L('Au', 'To', 'Hasta');
  const acts = smart.activities || [];
  if (i === 0) {
    const status = [
        L('Travail', 'Work', 'Trabajo'),
        L('Matin libre', 'AM free', 'Mañana libre'),
        L('Après-midi libre', 'PM free', 'Tarde libre'),
        L('Libre', 'Free', 'Libre'),
      ],
      school = {
        away: L('Absent', 'Away', 'Ausente'),
        school: L('École', 'School', 'Escuela'),
        break: L('À la maison', 'Home', 'En casa'),
      };
    const care = L('Garde proposée', 'Suggested care', 'Cuidado sugerido');
    render(
      form(
        'week36',
        input('start', start, base, 'date', 'required min="1900-01-01" max="2199-11-30"') +
          select(
            'count',
            h('daysLabel33'),
            [7, 14, 31].map((n) => [n, n]),
          ),
        L('Afficher', 'Show', 'Mostrar'),
      ) +
        row(
          btn('helpers', L('Aidants et tarifs', 'Helpers and rates', 'Ayudantes y tarifas')),
          btn('print', L('Imprimer', 'Print', 'Imprimir')),
        ) +
        '<div id="gridFamily"></div>',
    );
    handlers.helpers = () => go('careDesk');
    handlers.print = () => window.print();
    let token = 0;
    handlers.week36 = async (d) => {
      const turn = ++token,
        last = add(d.start, +d.count - 1),
        first = +d.start.slice(0, 4),
        final = +last.slice(0, 4);
      const data = await Promise.all(
        Array.from({ length: final - first + 1 }, (_, i) =>
          job(
            'familyGrid',
            { ...plan(first + i) },
            i ? final + '-01-01' : d.start,
            i || final === first ? last : first + '-12-31',
          ),
        ),
      );
      if (token !== turn || !find('#gridFamily')) return;
      const rows = data.flatMap((x) => x.rows);
      find('#gridFamily').innerHTML =
        (data.some((x) => x.partial)
          ? '<p>⚠ ' +
            L(
              'Calendrier scolaire incomplet. Vérifiez les jours de garde.',
              'School data incomplete. Verify childcare dates.',
              'Calendario escolar incompleto. Comprueba las fechas.',
            ) +
            '</p>'
          : '') +
        '<h3>' +
        L('Disponibilités communes', 'Everyone free', 'Todos libres') +
        ' · ' +
        rows.filter((r) => r.common).length +
        '</h3><p>' +
        L('Sans garde', 'Uncovered', 'Sin cuidado') +
        ' · ' +
        rows.filter((r) => r.gap).length +
        ' · ' +
        L('Coût estimé', 'Estimated cost', 'Coste estimado') +
        ' ' +
        money(data.reduce((n, x) => n + x.cost, 0)) +
        ' · ' +
        L('Économie possible', 'Potential savings', 'Ahorro posible') +
        ' ' +
        money(data.reduce((n, x) => n + x.avoid, 0)) +
        '</p>' +
        row(...parents.map((p, j) => e(p.name) + ' · ' + data.reduce((n, x) => n + x.counts[j], 0))) +
        tab(
          [
            'Date',
            ...all.map((p) => e([p.profile36?.avatar, p.name].filter(Boolean).join(' '))),
            care,
            L('Activités', 'Activities', 'Actividades'),
          ],
          rows.map((r) => [
            r.day,
            ...r.masks.map((x) => status[x]),
            ...r.breaks.map((x) => school[x]),
            r.gap
              ? '<mark>⚠ ' + L('Sans garde', 'Uncovered', 'Sin cuidado') + '</mark>'
              : (r.common ? '★ ' : '') + e(r.owner),
            r.acts
              .map((x) =>
                e([all.find((p) => p.id === x.member)?.name, x.time, x.title].filter(Boolean).join(' · ')),
              )
              .join(', '),
          ]),
        ) +
        '<small>' +
        L(
          'Les propositions équilibrent les journées complètes disponibles. Vérifiez les horaires et les données scolaires.',
          'Suggestions balance available full days. Check schedules and school coverage.',
          'Las sugerencias equilibran días completos. Revisa horarios y datos escolares.',
        ) +
        '</small>';
    };
    return handlers.week36({ start: base, count: 7 });
  }
  if (i === 1) {
    render(
      row(
        btn('settings', L('Membres et congés', 'Members and leave', 'Miembros y permisos')),
        btn(
          'helpers',
          L('Cycles, garde et aidants', 'Shifts, custody and helpers', 'Turnos, custodia y ayuda'),
        ),
      ) +
        all
          .map((p, n) => {
            const v = p.profile36 || {};
            return (
              '<details ' +
              (n ? '' : 'open') +
              '><summary>' +
              e((v.avatar || '◉') + ' ' + p.name) +
              '</summary>' +
              form(
                'profile36_' + n,
                input('name', L('Nom', 'Name', 'Nombre'), p.name) +
                  input('avatar', 'Avatar', v.avatar || '', 'text', 'maxlength="12"') +
                  input('color', L('Couleur', 'Color', 'Color'), p.color, 'color') +
                  input('school', L('Établissement', 'School', 'Colegio'), v.school, 'text', '') +
                  (p.role === 'child'
                    ? select(
                        'zone',
                        'Zone',
                        [
                          ['—', '—'],
                          ['A', 'A'],
                          ['B', 'B'],
                          ['C', 'C'],
                          ['custom', L('Personnalisée', 'Custom', 'Personalizada')],
                        ],
                        p.schoolZone || '—',
                      )
                    : input('hours', L('Horaires', 'Working hours', 'Horario'), v.hours, 'text', '')) +
                  input('needs', L('Contraintes', 'Constraints', 'Restricciones'), v.needs, 'text', '') +
                  input(
                    'travel',
                    L('Préférences de voyage', 'Trip preferences', 'Preferencias de viaje'),
                    v.travel,
                    'text',
                    '',
                  ),
              ) +
              '</details>'
            );
          })
          .join(''),
    );
    handlers.settings = () => go('settings');
    handlers.helpers = () => go('careDesk');
    all.forEach(
      (p, n) =>
        (handlers['profile36_' + n] = ({ name, color, zone, ...profile36 }) => {
          const next = { ...p, name, color, profile36 };
          if (zone === '—') delete next.schoolZone;
          else if (zone) next.schoolZone = zone;
          save({ family: s.family.map((x) => (p.id === x.id ? next : x)) });
        }),
    );
    return;
  }
  if (i === 2) {
    const closure = L('Fermeture scolaire', 'School closure', 'Cierre escolar'),
      activity = L('Activité', 'Activity', 'Actividad');
    render(
      form(
        'activity36',
        select('kind', 'Type', [
          ['activity', activity],
          ['closure', closure],
        ]) +
          select('member', member, [['', h('family')], ...people]) +
          input('title', title) +
          input('start', start, base, 'date') +
          input('end', end, base, 'date') +
          input('time', L('Heure', 'Time', 'Hora'), '', 'time', ''),
        h('add'),
      ) +
        acts
          .map((x, j) =>
            row(
              e(
                [
                  x.start,
                  x.end,
                  x.time,
                  x.kind === 'closure' ? closure : activity,
                  all.find((p) => p.id === x.member)?.name,
                  x.title,
                ]
                  .filter(Boolean)
                  .join(' · '),
              ),
              btn('remove' + j, '×'),
            ),
          )
          .join(''),
    );
    handlers.activity36 = (d) => {
      if (d.start > d.end || !d.title.trim()) throw Error();
      store({ activities: [...acts, { ...d, id: uid() }] });
    };
    acts.forEach(
      (_, j) => (handlers['remove' + j] = () => store({ activities: acts.filter((_, k) => k !== j) })),
    );
    return;
  }
  return share(a);
}

function share({ s, ctx, find, handlers, render, smart, store, save, fragment }) {
  const log = smart.history || [],
    stamp = (author, items) =>
      [
        ...items.map((x) => ({
          author,
          time: Date.now(),
          title: (x.after || x.before).title,
          action: !x.after ? '−' : x.before ? '↺' : '+',
        })),
        ...log,
      ].slice(0, 100);
  const events = publicEvents([
    ...s.events,
    ...s.vacations.filter((x) => x.status !== 'rejected').map((x) => ({ ...x, id: 'trip36-' + x.id })),
    ...(smart.activities || []).map((x) => ({ ...x, id: 'act36-' + x.id })),
  ]);
  const pass = input(
    'pass',
    L(
      'Phrase secrète (12 caractères minimum)',
      'Passphrase (12+ characters)',
      'Clave (12 caracteres mínimo)',
    ),
    '',
    'password',
    'required minlength="12" autocomplete="off"',
  );
  const note = L(
    'Titres et dates des événements, congés et activités. Les congés reçus sont des événements sans débit. Transmettez la phrase secrète séparément.',
    'Event, leave and activity titles and dates. Incoming leave becomes an event without a debit. Share the passphrase separately.',
    'Títulos y fechas de eventos, permisos y actividades. Los permisos se reciben como eventos sin débito. Comparte la clave por separado.',
  );
  const read = L('Lecture seule', 'Read only', 'Solo lectura');
  render(
    '<p>' +
      note +
      '</p>' +
      form(
        'send36',
        input('author', L('Auteur', 'Author', 'Autor'), smart.author || s.family[0]?.name || '') +
          pass +
          check('readonly', read, true) +
          check(
            'delta',
            L(
              'Modifications depuis le dernier repère',
              'Changes since the last checkpoint',
              'Cambios desde el último punto',
            ),
            false,
          ),
        L('Chiffrer', 'Encrypt', 'Cifrar'),
      ) +
      '<div id="out36"></div><hr>' +
      form(
        'receive36',
        (fragment
          ? '<p>QR ✓</p>'
          : input(
              'file',
              L('Fichier familial', 'Family file', 'Archivo familiar'),
              '',
              'file',
              'required accept=".json"',
            )) + pass,
        L('Déchiffrer et vérifier', 'Decrypt and review', 'Descifrar y revisar'),
      ) +
      '<div id="diff36"></div><details><summary>' +
      L('Historique par auteur', 'History by author', 'Historial por autor') +
      '</summary>' +
      log
        .map((x) => row(e(new Date(x.time).toLocaleDateString()), e(x.author), e(x.action + ' ' + x.title)))
        .join('') +
      '</details>',
  );
  handlers.send36 = async (d) => {
    const items = changes(events, d.delta ? smart.checkpoint : []);
    const data = { kind: 'family36', author: d.author, readonly: !!d.readonly, items };
    const file = JSON.stringify(await pack(data, d.pass));
    const out = find('#out36');
    if (!out || !out.isConnected) return;
    out.innerHTML =
      row(
        e(items.length) + ' · ' + e(d.author),
        btn('download', L('Télécharger', 'Download', 'Descargar'), true),
        btn('mark', L('Enregistrer ce repère', 'Save checkpoint', 'Guardar punto')),
      ) + '<div id="qr36"></div>';
    handlers.download = () => ctx.exportFile('Escale-family.json', file, 'application/json');
    handlers.mark = () =>
      store({
        author: d.author,
        checkpoint: events,
        history: stamp(d.author, changes(events, smart.checkpoint)),
      });
    const url = 'https://escale.alaeddinenajjar.com/#family36=' + btoa(file);
    if (url.length <= 1800) {
      const { default: qr } = await import('./qr36.js');
      const code = qr(0, 'M');
      code.addData(url, 'Byte');
      code.make();
      if (out.isConnected) out.querySelector('#qr36').innerHTML = code.createSvgTag(3, 12);
    } else
      out.querySelector('#qr36').textContent = L(
        'Trop volumineux pour un QR code. Utilisez le fichier.',
        'Too large for QR. Use the file.',
        'Usa el archivo. Demasiado grande para QR.',
      );
  };
  handlers.receive36 = async (d) => {
    const out = find('#diff36');
    out.replaceChildren();
    if (d.file?.size > 5000000) throw Error();
    const data = await unpack(JSON.parse(fragment ? atob(fragment) : await d.file.text()), d.pass);
    if (
      data.kind !== 'family36' ||
      typeof data.author !== 'string' ||
      typeof data.readonly !== 'boolean' ||
      !Array.isArray(data.items) ||
      data.items.length > 5000
    )
      throw Error();
    const ids = new Set();
    for (const x of data.items) {
      if ((!x.before && !x.after) || ids.has(x.id)) throw Error();
      ids.add(x.id);
      for (const val of [x.before, x.after])
        if (val) {
          if (val.id !== x.id) throw Error();
          validate({ ...s, events: [val] });
        }
    }
    const rows = mergeRows(events, data.items);
    const text = (x) => (x ? e(x.title + ' · ' + x.start + ' → ' + x.end) : '—');
    out.innerHTML =
      '<h3>' +
      e(data.author) +
      (data.readonly ? ' · ' + read : '') +
      '</h3>' +
      tab(
        [L('Local', 'Local', 'Local'), L('Reçu', 'Incoming', 'Recibido'), ''],
        rows.map((x, i) => [
          text(x.local),
          text(x.after),
          data.readonly || x.same || (x.local && !s.events.some((ev) => ev.id === x.id))
            ? x.same
              ? '✓'
              : ''
            : check(
                'a' + i,
                (x.conflict ? '⚠ ' + L('Conflit', 'Conflict', 'Conflicto') + ' · ' : '') +
                  (x.after ? L('Accepter', 'Accept', 'Aceptar') : h('delete')),
                !x.conflict && !!x.after,
              ),
        ]),
      ) +
      (data.readonly
        ? ''
        : btn('accept', L('Fusionner la sélection', 'Merge selected', 'Combinar selección'), true));
    handlers.accept = () => {
      if (data.readonly) return;
      const selected = rows.filter((x, i) => !x.same && out.querySelector('[name=a' + i + ']')?.checked),
        next = new Map(s.events.map((x) => [x.id, x]));
      for (const x of selected) {
        if (x.after)
          next.set(x.id, { ...next.get(x.id), ...publicEvents([x.after])[0], origin36: data.author });
        else next.delete(x.id);
      }
      if (selected.length)
        save({ events: [...next.values()], smart36: { ...smart, history: stamp(data.author, selected) } });
    };
  };
}
