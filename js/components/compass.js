import { coach, suggest, voice } from './coach39.js';
import { offline } from '../modules/network39.js';
import { normalize } from '../modules/advisor39.js';
import { e, t, h, money } from '../ui.js?v=31';
import { followUp, windows, recap } from '../modules/compass.js';
import { carePlan } from '../modules/care.js';
import { canUse, spend } from '../modules/allowance.js';
import { summary } from '../modules/annual.js';
import { today } from '../modules/dates.js';

const tr = (fr, en, es) => ({ fr, en, es })[document.documentElement.lang] ?? fr;
const el = (id) => document.getElementById(id);
const labelDays = (n) => n + ' ' + tr('jours', 'days', 'días');
const local = () => tr('Calculs locaux', 'Local calculations', 'Cálculos locales');
const examples = (year) => [
  tr('10 jours en posant 4 jours', '10 days using 4 days', '10 días con 4 días'),
  tr('Vacances en août', 'Holidays in August', 'Vacaciones en agosto'),
  tr('Mon solde CP et RTT', 'Leave balance', 'Saldo de permisos'),
  tr('Combien de jours de garde ?', 'Childcare days?', '¿Días de cuidado?'),
  tr('Économiser 500 €', 'Save 500 €', 'Ahorrar 500 €'),
  tr('Compare', 'Compare', 'Compara') + ' ' + (year - 1) + ' / ' + year,
  tr(
    'Ajoute un voyage à Djerba du 10 au 24 juillet',
    'Add a trip to Djerba from July 10 to 24',
    'Agrega un viaje a Djerba del 10 al 24 de julio',
  ),
];
const line = (k, v) => `<p><b>${e(k)}</b> · ${e(v)}</p>`;
const report = (r) =>
  line(r.year, [labelDays(r.count), r.places.length + ' ' + t('places'), money(r.forecast)].join(' · '));
const warning = () => `<small>${h('incomplete')}</small>`;
const draftLabel = () => tr('Vérifier le brouillon', 'Review draft', 'Revisar borrador');
const intents = ['window', 'budget', 'care', 'balance', 'compare', 'wrapped'];

export function assistant(ctx) {
  const { state, open, edit, forYear } = ctx;
  const samples = [
    ...examples(state.year),
    tr(
      'Deux semaines en août avec seulement huit jours de congés',
      'Two weeks in August using only eight days',
      'Dos semanas en agosto con solo ocho días',
    ),
    tr(
      '3 destinations pour 4 personnes avec 1500 €',
      '3 destinations for 4 people under 1500 €',
      '3 destinos para 4 personas por 1500 €',
    ),
    tr(
      'Décaler mes vacances de trois jours',
      'Shift my vacation by three days',
      'Retrasar mis vacaciones tres días',
    ),
    tr('Rapport mensuel et habitudes', 'Monthly report and habits', 'Informe mensual y hábitos'),
    tr('Du temps en famille', 'Family time', 'Tiempo en familia'),
  ];
  let history = [...(state.chat39 || [])];
  const prompt = tr(
    'Posez une question sur votre planning',
    'Ask about your calendar',
    'Pregunta sobre tu calendario',
  );
  open(
    'Escale AI 2.0',
    `<section id="ai30"><small>${local()} · ${state.year}</small>
 <button type="button" class="secondary" data-action="intelligence31">${tr('Score, alertes et optimisation', 'Score, alerts and optimization', 'Puntuación, avisos y optimización')}</button>
 <div id="chat30" role="log" aria-live="polite"><article><strong>${prompt}</strong><p>${tr('Essayez une de ces demandes ou précisez vos dates.', 'Try a suggestion or enter your own dates.', 'Prueba una sugerencia o indica fechas.')}</p></article></div>
 <div class="suggest30">${samples.map((x, i) => `<button type="button" class="secondary" data-ask="${i}">${e(x)}</button>`).join('')}</div>
 <form id="ask30"><input name="question" aria-label="${prompt}" placeholder="${prompt}" required maxlength="280" autocomplete="off"><button class="primary">${tr('Envoyer', 'Send', 'Enviar')}</button></form>
 <label class="tick36"><input type="checkbox" id="memory39" ${state.chat39 ? 'checked' : ''}>${tr('Mémoriser mes 12 dernières questions dans ce foyer', 'Remember my last 12 questions in this household', 'Recordar mis últimas 12 preguntas en este hogar')}</label>
 ${navigator.gpu ? '<label class="tick36"><input id="gpu39" type="checkbox"> WebGPU · ' + tr('Destinations', 'Destinations', 'Destinos') + '</label>' : ''}
 <button hidden class="secondary" id="voice39">${tr('Dicter sur cet appareil', 'Dictate on device', 'Dictar en el dispositivo')}</button>
 <button class="secondary" id="clear30" >${tr('Effacer', 'Clear', 'Borrar')}</button>
 <button class="secondary" id="model30" hidden>${tr('Activer le modèle local facultatif (téléchargement possible)', 'Enable optional on-device model (may download)', 'Activar modelo local opcional (posible descarga)')}</button>
 <small id="status30" role="status"></small></section>`,
  );
  const root = el('ai30'),
    chat = el('chat30'),
    form = el('ask30'),
    input = form.elements.question,
    model = el('model30'),
    status = el('status30');
  let previous,
    session,
    busy = false;
  const active = () => root.isConnected && root.closest('dialog')?.open;
  const memory = el('memory39');
  voice(root, input, status);
  memory.onchange = () => {
    history = [];
    ctx.save({ chat39: memory.checked ? [] : undefined }, false);
  };
  for (const q of history) {
    const p = document.createElement('p');
    p.textContent = q;
    chat.append(p);
    const intent = followUp(normalize(q), state.year, previous);
    previous = intent.kind === 'window' ? intent : null;
  }
  if (ctx.pref('power') !== '1')
    suggest(forYear(state.year), { limit: 3, family: true })
      .then((rows) => {
        if (active() && rows.length && !busy && !input.value) {
          const r = rows[0];
          root.querySelector('small').textContent +=
            ' · ' +
            tr('En famille', 'Family time', 'En familia') +
            ' ' +
            r.start +
            ' → ' +
            r.end +
            ' · ' +
            t('reason', { cost: r.cost, duration: r.n });
        }
      })
      .catch(() => {});
  const api = offline() ? null : globalThis.LanguageModel;
  if (api?.availability)
    api
      .availability()
      .then((v) => {
        model.hidden = !['available', 'downloadable', 'downloading'].includes(v);
      })
      .catch(() => {});
  model.onclick = async () => {
    if (offline()) return;
    model.disabled = true;
    status.textContent = t('loading');
    try {
      session = await api.create();
      if (!active()) {
        session.destroy();
        return;
      }
      model.hidden = true;
      status.textContent = tr('Modèle local actif', 'Local model active', 'Modelo local activo');
    } catch {
      model.disabled = false;
      status.textContent = t('actionError');
    }
  };
  const observer = new MutationObserver(() => {
    if (!active()) {
      observer.disconnect();
      session?.destroy();
      previous = null;
      chat.replaceChildren();
      input.value = '';
    }
  });
  observer.observe(root.closest('dialog'), { childList: true, attributes: true, attributeFilter: ['open'] });
  function reply(text, action, caption = draftLabel()) {
    const box = document.createElement('article');
    box.innerHTML = text;
    if (action) {
      const b = document.createElement('button');
      b.className = 'primary';
      b.textContent = caption;
      b.onclick = action;
      box.append(b);
    }
    chat.append(box);
    chat.scrollTop = chat.scrollHeight;
  }
  async function answer(q) {
    const plan = forYear(q.year);
    if (q.year !== state.year && !['compare', 'wrapped'].includes(q.kind)) reply(line(t('year'), q.year));
    if (q.kind === 'wrapped') return wrapped(ctx, q.year);
    if (q.kind === 'badDate')
      return reply(
        tr(
          'Précisez les dates, par exemple du 10 au 24 juillet.',
          'Enter dates such as July 10 to 24.',
          'Indica fechas como del 10 al 24 de julio.',
        ),
      );
    if (q.kind === 'create') {
      const item = { start: q.start, end: q.end, type: q.type, title: q.place || t(q.type) };
      if (q.place) item.travel = { destination: q.place };
      return reply(
        line(item.title, q.start + ' → ' + q.end) +
          tr(
            'Rien ne sera ajouté avant votre confirmation.',
            'Nothing is added until you confirm.',
            'No se añadirá nada sin confirmar.',
          ),
        () => edit('vacations', item),
      );
    }
    if (q.kind === 'compare') {
      const years = q.years.length > 1 ? q.years.slice(0, 2) : [q.year === 1900 ? 1901 : q.year - 1, q.year];
      return reply(
        `<strong>${h('vacations')} · ${h('places')} · ${h('forecast')}</strong>` +
          years.map((y) => report(recap(forYear(y)))).join(''),
      );
    }
    if (q.kind === 'balance')
      return reply(
        summary(plan)
          .parents.map((p) => line(p.name, p.cp + ' CP · ' + p.rtt + ' RTT · ' + p.expiry))
          .join('') || h('emptyParents'),
      );
    if (q.kind === 'care' || q.kind === 'budget') {
      const care = carePlan(plan),
        rows = care.rows.filter((r) => !q.month || r.date.slice(5, 7) === q.month);
      if (q.kind === 'care')
        return reply(
          line(
            t('needCare'),
            labelDays(rows.filter((r) => ['needCare', 'checkRemote'].includes(r.solution)).length),
          ) +
            line(t('careBill'), money(rows.reduce((n, r) => n + r.cost, 0))) +
            (care.unknown ? warning() : ''),
        );
      const choices = rows
        .filter((r) => r.date >= today() && r.cost > 0 && r.candidate)
        .sort((a, b) => b.cost - a.cost);
      const candidates = [];
      let saved = 0;
      for (const r of choices) {
        const p = r.candidate;
        const type = canUse(p, 'cp', r.date) ? 'cp' : 'rtt';
        if (!canUse(p, type, r.date)) continue;
        spend(p, type, r.date);
        candidates.push(line(r.date, p.name + ' · ' + type.toUpperCase() + ' · ' + money(r.cost)));
        saved += r.cost;
        if (q.target ? saved >= q.target : candidates.length === 3) break;
      }
      return reply(
        line(t('forecast'), money(summary(plan).forecast)) +
          line(t('careBill'), money(care.spent)) +
          (q.target ? line(tr('Objectif', 'Goal', 'Objetivo'), money(q.target)) : '') +
          line(t('saving'), money(saved)) +
          (candidates.join('') ||
            line(
              t('childcare'),
              tr(
                'Aucun coût évitable identifié. Vérifiez vos tarifs de garde.',
                'No avoidable costs found. Check your care rates.',
                'No se detectaron costes evitables. Revisa las tarifas.',
              ),
            )) +
          (care.unknown ? warning() : ''),
        q.year === state.year ? () => ctx.care() : null,
        t('careDesk'),
      );
    }
    if (q.kind === 'window') {
      let rows = await suggest(plan, q);
      if (!active()) return;
      if (!rows.length && q.duration > 3 && q.duration <= 31) {
        for (let n = q.duration - 1; n >= 3 && !rows.length; n--) rows = windows(plan, { ...q, duration: n });
        if (rows.length)
          reply(
            tr(
              'Durée demandée indisponible. Voici la plus longue alternative dans cette limite.',
              'Requested duration unavailable. Here is the longest alternative within the same allowance.',
              'Duración no disponible. Esta es la alternativa más larga con el mismo límite.',
            ),
          );
      }
      if (!rows.length) return reply(h('emptyIdeas'), () => ctx.lab(), t('lab'));
      reply(
        rows
          .map((r) =>
            line(
              r.start + ' → ' + r.end,
              t('reason', { cost: r.cost, duration: r.n }) + ' · ' + t('schoolHolidays') + ' ' + r.school,
            ),
          )
          .join('') + (!plan.schoolHolidays.length || plan.schoolPending ? warning() : ''),
        () =>
          edit('vacations', { type: 'trip', title: t('newTrip'), start: rows[0].start, end: rows[0].end }),
      );
      return;
    }
    reply(
      tr(
        'Je peux chercher des dates, comparer deux années ou préparer un voyage. Utilisez les exemples ci-dessous.',
        'I can find dates, compare years or draft a trip. Try an example below.',
        'Puedo buscar fechas, comparar años o preparar un viaje. Prueba los ejemplos.',
      ),
    );
  }
  el('clear30').onclick = () => {
    if (!busy) {
      if (memory.checked) {
        history = [];
        ctx.save({ chat39: [] }, false);
      }
      session?.destroy();
      session = null;
      status.textContent = '';
      if (api?.availability && model.disabled) {
        model.hidden = false;
        model.disabled = false;
      }
      previous = null;
      chat.replaceChildren();
      input.value = '';
      input.focus();
    }
  };
  root.querySelector('.suggest30').onclick = (ev) => {
    if (ev.target.dataset.ask != null && !busy) {
      input.value = samples[ev.target.dataset.ask];
      form.requestSubmit();
    }
  };
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    input.value = '';
    busy = true;
    const question = document.createElement('p');
    question.textContent = text;
    chat.append(question);
    try {
      if (memory.checked) {
        history = [...history, text].slice(-12);
        ctx.save({ chat39: history }, false);
      }
      const normalized = normalize(text);
      const q = followUp(
        /^(ajout|cree|add|create|planifi|anade|agrega|crear)/i.test(normalized) ? text : normalized,
        state.year,
        previous,
      );
      if (
        await coach(
          ctx,
          text,
          q,
          (...a) => {
            if (active()) reply(...a);
          },
          el('gpu39')?.checked,
        )
      ) {
        previous = null;
        return;
      }
      if (!active()) return;
      if (q.kind === 'window') previous = q;
      else previous = null;
      if (session && q.kind === 'help') {
        try {
          const intent = await session.prompt(
            'Classify this travel planning question. Reply with exactly one word: window, budget, care, balance, compare, wrapped, unknown. Question: ' +
              text,
          );
          if (intents.includes(intent.trim())) q.kind = intent.trim();
        } catch {
          status.textContent = t('actionError');
        }
      }
      if (active()) await answer(q);
    } catch {
      if (active()) reply(h('actionError'));
    } finally {
      busy = false;
      if (active()) input.focus();
    }
  };
}

export function wrapped(ctx, year = ctx.state.year) {
  const { open, state, forYear, exportFile } = ctx;
  const r = recap({ ...forYear(year), kit: state.kit });
  const title = 'Escale Wrapped';
  const leave = tr('Jours de congés au calendrier', 'Calendar leave days', 'Días de vacaciones');
  const family = tr('Jours libres ensemble', 'Days free together', 'Días libres juntos');
  const bridge = tr('Votre meilleur pont', 'Your best long weekend', 'Tu mejor puente');
  const budget = tr('Écart au budget', 'Budget difference', 'Diferencia presupuestaria');
  const photos = tr('Souvenirs', 'Memories', 'Recuerdos');
  const empty = tr('Aucune donnée', 'No data', 'Sin datos');
  const slides = [
    [
      leave,
      r.count,
      tr(
        'Demandes incluses, doublons retirés',
        'Includes requests, overlaps counted once',
        'Incluye solicitudes sin duplicar días',
      ),
    ],
    [family, r.together, t('longest') + ' · ' + labelDays(r.longest)],
    [t('places'), r.places.length, r.places.join(' · ') || empty],
    [
      bridge,
      r.best ? labelDays(r.best.n) : '—',
      r.best
        ? r.best.start +
          ' → ' +
          r.best.end +
          ' · ' +
          labelDays(r.best.charged) +
          ' ' +
          tr('débités', 'charged', 'usados')
        : empty,
    ],
    [
      budget,
      r.delta == null ? '—' : money(r.delta),
      t('actual') +
        ' · ' +
        money(r.actual) +
        ' · ' +
        tr(
          'Prévu moins réel sur les séjours chiffrés',
          'Planned minus actual for priced trips',
          'Previsto menos real en viajes con importes',
        ),
    ],
    [
      photos,
      r.photos.length,
      r.photos.length
        ? title + ' ' + year
        : tr(
            'Ajoutez des photos au carnet de voyage',
            'Add photos to the travel journal',
            'Añade fotos al diario de viaje',
          ),
    ],
  ];
  open(
    title,
    `<div id="wrapped30"><div class="top30"><button class="secondary" id="past30" ${year <= 1900 ? 'disabled' : ''}>← ${year - 1}</button><strong>${year}</strong><button class="secondary" id="future30" ${year >= 2199 ? 'disabled' : ''}>${year + 1} →</button></div>
 <section id="story30" aria-live="polite"></section>
 <div class="top30"><button class="secondary" id="prev30" aria-label="${h('previousMonth').split(' ')[0]}">←</button><div id="steps30"></div><button class="primary" id="next30">→</button></div>
 <small>${tr('Carte sans noms, dates précises, photos ni montants.', 'Card excludes names, exact dates, photos and amounts.', 'Tarjeta sin nombres, fechas exactas, fotos ni importes.')}</small>
 <button class="secondary" id="card30">${tr('Télécharger ma carte PNG', 'Download my PNG card', 'Descargar tarjeta PNG')}</button></div>`,
  );
  const story = el('story30'),
    steps = el('steps30');
  let index = 0,
    photo = 0;
  function draw() {
    const [label, value, detail] = slides[index];
    story.dataset.slide = index;
    story.innerHTML = `<div><small>ESCALE · ${year} / 0${index + 1}</small><h3>${e(label)}</h3><strong>${e(value)}</strong><p>${e(detail)}</p></div>`;
    if (index === 5 && r.photos.length) {
      const img = new Image();
      img.src = r.photos[photo];
      img.alt = photos + ' ' + (photo + 1);
      const b = document.createElement('button');
      b.append(img);
      b.append(photo + 1 + ' / ' + r.photos.length + ' →');
      b.onclick = () => {
        photo = (photo + 1) % r.photos.length;
        draw();
      };
      story.append(b);
    }
    steps.textContent = index + 1 + ' / ' + slides.length;
    el('prev30').disabled = index === 0;
    el('next30').textContent = index === slides.length - 1 ? '↻' : '→';
  }
  el('prev30').setAttribute('aria-label', tr('Précédent', 'Previous', 'Anterior'));
  el('next30').setAttribute('aria-label', tr('Suivant', 'Next', 'Siguiente'));
  el('prev30').onclick = () => {
    index--;
    draw();
  };
  el('next30').onclick = () => {
    index = (index + 1) % slides.length;
    draw();
  };
  el('past30').onclick = () => wrapped(ctx, year - 1);
  el('future30').onclick = () => wrapped(ctx, year + 1);
  el('card30').onclick = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const g = canvas.getContext('2d'),
      gradient = g.createLinearGradient(0, 0, 1080, 1350);
    gradient.addColorStop(0, '#082664');
    gradient.addColorStop(1, '#1461d5');
    g.fillStyle = gradient;
    g.fillRect(0, 0, 1080, 1350);
    for (const [x, y, size, color] of [
      [946, 62, 256, '#27c4e6'],
      [900, 170, 114, '#ffd663'],
      [130, 1455, 240, '#ff8366'],
    ]) {
      g.beginPath();
      g.arc(x, y, size, 0, 2 * Math.PI);
      g.fillStyle = color;
      g.fill();
    }
    const write = (text, y, size, color = '#fff') => {
      g.fillStyle = color;
      g.font = 'bold ' + size + 'px sans-serif';
      g.fillText(text, 82, y, 900);
    };
    write(title, 130, 67);
    write(year, 282, 140, '#ffde72');
    slides.slice(0, 3).forEach(([key, value], i) => {
      write(value, 508 + i * 246, 139);
      write(key, 577 + i * 246, 45, '#c7efff');
    });
    write('escale.alaeddinenajjar.com', 1245, 37);
    canvas.toBlob((blob) => {
      if (blob) exportFile('Escale-Wrapped-' + year + '.png', blob, 'image/png');
    });
  };
  draw();
}
