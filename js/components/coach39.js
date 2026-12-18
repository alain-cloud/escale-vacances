import { normalize, shift, estimate } from '../modules/advisor39.js';
import { windows } from '../modules/compass.js';
import { summary, planned } from '../modules/annual.js';
import { today } from '../modules/dates.js';
import { tr as L } from './deck36.js';
import { money, t, e } from '../ui.js?v=31';
export function suggest(plan, q) {
  return new Promise((resolve) => {
    let worker;
    const fallback = () => {
      worker?.terminate();
      resolve(windows(plan, q));
    };
    try {
      worker = new Worker(new URL('../modules/worker39.js', import.meta.url), { type: 'module' });
      worker.onmessage = (ev) => {
        worker.terminate();
        resolve(ev.data);
      };
      worker.onerror = fallback;
      worker.postMessage([plan, q]);
    } catch {
      fallback();
    }
  });
}
const line = (a, b) => `<p><b>${e(a)}</b> · ${e(b)}</p>`;
export function voice(root, input, status) {
  const Voice = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  if (!Voice || !('processLocally' in Voice.prototype) || !Voice.available) return;
  const lang = { fr: 'fr-FR', en: 'en-US', es: 'es-ES' }[document.documentElement.lang];
  const button = root.querySelector('#voice39');
  Voice.available({ langs: [lang], processLocally: true })
    .then((v) => (button.hidden = v !== 'available'))
    .catch(() => {});
  button.onclick = () => {
    const mic = new Voice();
    mic.lang = lang;
    mic.processLocally = true;
    mic.onresult = (ev) => {
      if (root.isConnected) {
        input.value = ev.results[0][0].transcript.slice(0, 280);
        input.focus();
      }
    };
    mic.onerror = () => (status.textContent = t('actionError'));
    mic.onend = () => (button.disabled = false);
    button.disabled = true;
    mic.start();
    root.closest('dialog').addEventListener('close', () => mic.abort(), { once: true });
  };
}
export async function coach(ctx, text, q, reply, gpu) {
  const s = normalize(text),
    plan = ctx.forYear(q.year),
    trips = plan.vacations
      .filter((v) => v.status !== 'rejected' && v.start.startsWith(String(plan.year)))
      .sort((a, b) => a.start.localeCompare(b.start));
  if (/destination|destino/.test(s) && q.kind !== 'create') {
    const people = +(
      s.match(/(\d+)\s*(person|people|adult|voyageur|traveller|viajer)/)?.[1] ||
      plan.family.length ||
      1
    );
    const n = +(s.match(/(\d+)\s*(jours?|days?|dias?)/)?.[1] || 3);
    const budget = q.target || +(s.match(/(?:budget|presupuesto|under|moins de)\D*(\d+)/)?.[1] || Infinity);
    if (!people || people > 100 || !n || n > 366) throw Error();
    const places = await (await fetch(new URL('../../data/destinations.json', import.meta.url))).json();
    const costs = await estimate(
      places.map((p) => p.daily),
      n * people,
      gpu,
    );
    const rows = places
      .map((p, i) => ({ ...p, cost: costs[i] }))
      .filter((p) => p.cost <= budget)
      .sort((a, b) => a.cost - b.cost)
      .slice(0, 3);
    reply(
      line(
        L('Estimations hors trajet', 'Estimates excluding transport', 'Estimaciones sin transporte'),
        people + ' × ' + n + ' ' + L('jours', 'days', 'días'),
      ) +
        (rows
          .map((p) => line(p.name, money(p.daily) + ' × ' + people + ' × ' + n + ' = ' + money(p.cost)))
          .join('') || t('emptyIdeas')),
    );
    return true;
  }
  if (/decal|deplac|shift|move|adelant|retras|mover/.test(s)) {
    const n =
      Number(s.match(/(\d+)\s*(jours?|days?|dias?)/)?.[1] || 0) *
      (/avant|plus tot|earlier|adelant|antes/.test(s) ? -1 : 1);
    const v =
      trips.find((v) => s.includes(normalize(v.title))) ||
      trips.find((v) => v.end >= today() && (!q.month || v.start.slice(5, 7) === q.month)) ||
      trips[0];
    if (!v || !n || n > 365 || n < -365) {
      reply(t('emptyIdeas'));
      return true;
    }
    const r = shift(plan, v, n),
      a = r.item;
    reply(
      line(v.title, v.start + ' → ' + a.start + ' … ' + a.end) +
        line(
          L('Jours travaillés cumulés', 'Total scheduled workdays', 'Jornadas acumuladas'),
          r.old + ' → ' + r.cost,
        ) +
        line(t('needCare'), r.before + ' → ' + r.after) +
        line(
          L('Chevauchements', 'Overlaps', 'Solapamientos'),
          r.conflicts.map((x) => x.title).join(', ') || '—',
        ) +
        L(
          'Vérifiez réservations et étapes séparément.',
          'Check bookings and route separately.',
          'Revisa reservas y etapas por separado.',
        ),
      a.start.startsWith(String(ctx.state.year)) && a.end.startsWith(String(ctx.state.year))
        ? () => ctx.edit('vacations', a, v.id)
        : null,
    );
    return true;
  }
  if (/mensuel|monthly|mensual|habitud|habit|costumbre/.test(s)) {
    const data = summary(plan),
      history = new Map();
    for (const v of plan.vacations.filter((x) => x.status !== 'rejected')) {
      const k = v.start.slice(5, 7);
      history.set(k, (history.get(k) || 0) + 1);
    }
    const best = [...history].sort((a, b) => b[1] - a[1])[0];
    reply(
      (best
        ? line(
            L(
              'Mois de départ fréquent, toutes années',
              'Frequent start month, all years',
              'Mes de inicio frecuente, todos los años',
            ),
            best[0] + ' × ' + best[1],
          )
        : '') +
        data.monthly
          .map((m, i) => {
            const mm = String(i + 1).padStart(2, '0');
            return q.month && mm !== q.month
              ? ''
              : line(
                  plan.year + '-' + mm,
                  trips.filter((v) => v.start.slice(5, 7) === mm).length +
                    ' ' +
                    t('vacations') +
                    ' · ' +
                    t('forecast') +
                    ' ' +
                    money(m.forecast) +
                    ' · ' +
                    t('needCare') +
                    ' ' +
                    data.gaps.filter((d) => d.slice(5, 7) === mm).length,
                );
          })
          .join(''),
    );
    return true;
  }
  if (q.target && /econom|save|ahorr/.test(s)) {
    let left = q.target;
    const parts = [];
    for (const v of trips
      .filter((x) => x.actual == null && x.end >= today())
      .sort((a, b) => planned(b) - planned(a))) {
      const cut = Math.min(left, planned(v) * 0.1);
      if (cut > 0) {
        parts.push(line(v.title, money(planned(v)) + ' → ' + money(planned(v) - cut)));
        left -= cut;
      }
    }
    reply(
      line(
        L(
          'Scénario · réduire les budgets futurs de 10 % maximum',
          'Scenario · cut future budgets by up to 10%',
          'Escenario · reducir presupuestos futuros hasta un 10 %',
        ),
        money(q.target - left) + ' / ' + money(q.target),
      ) + parts.join(''),
    );
  }
  return false;
}
