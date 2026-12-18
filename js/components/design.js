import { h, t, e, button } from '../ui.js?v=31';
import { today, add } from '../modules/dates.js';

const $ = (s) => document.querySelector(s);
const skyEnabled = (pref) => pref('motion') !== '0';
const colors = {
  ocean: '#1554af',
  sunset: '#ae3e24',
  alps: '#096681',
  midnight: '#3540a4',
  sakura: '#a32462',
  minimal: '#354152',
  tropical: '#006959',
};
const links = ['planning', 'overview', 'compare', 'ponts', 'travel', 'agenda'];
const names = ['calendar', 'dashboard', 'compareTitle', 'navBridges', 'travel', 'agenda'];
export function decorate(plan, pref) {
  const root = document.documentElement;
  const skin = pref('skin');
  root.dataset.skin = skin ?? '';
  root.dataset.density = pref('density') ?? 'comfort';
  root.dataset.power = pref('power') === '1' ? 'low' : 'normal';
  if (Object.hasOwn(colors, skin)) {
    for (const key of ['--accent', '--accent-hover']) root.style.setProperty(key, colors[skin]);
    root.style.setProperty('--button-text', '#fff');
  }
  for (const id of links)
    document
      .querySelectorAll('nav a[href="#' + id + '"]')
      .forEach(
        (a) =>
          (a.hidden =
            pref('nav-' + id) === '0' || !!plan.hiddenSections?.includes(id === 'ponts' ? 'sidebar' : id)),
      );
  const control = $('#tools');
  control.insertAdjacentHTML(
    'afterbegin',
    '<button class="primary aiLaunch" data-action="assistant30">✦ Escale AI</button><button class="secondary wrapLaunch" data-action="wrapped30">Escale Wrapped</button>');
  control.insertAdjacentHTML('beforeend',
    '<button class="secondary" data-action="intelligence31">✦ '+({fr:'Bilan des congés',en:'Leave review',es:'Análisis de permisos'}[document.documentElement.lang]||'Escale Intelligence')+'</button>'+
    '<button class="secondary" data-action="explorer32">Escale Explorer</button>'+
    '<button class="secondary" data-action="wallet33">Escale Wallet</button>'+
    '<button class="secondary" data-action="travel37">Travel Assistant</button>'+
    '<button class="secondary" data-action="security38">'+({fr:'Centre de confidentialité',en:'Privacy center',es:'Centro de privacidad'}[document.documentElement.lang]||'Privacy')+'</button>'+
    button('lab', 'lab', 'sparkle', 'secondary') +
      button('periodTool', 'periodTool', 'calendar', 'secondary') +
      button('kit29', 'kit29', 'pin', 'secondary') +
      button('design', 'design', 'grid', 'secondary'),
  );
  const due = plan.kit?.docs.filter((d) => d.until <= add(today(), 90)) ?? [];
  if (due.length)
    control.insertAdjacentHTML(
      'beforeend',
      `<button class="danger" data-action="docs">${h('until')} · ${due.length} · ${e(due.map((x) => x.until).sort()[0])}</button>`,
    );
  const intro = $('#intro');
  intro.querySelectorAll('.custom29,.effects29,.next29').forEach((x) => x.remove());
  if (plan.banner) {
    const pic = new Image();
    pic.src = plan.banner;
    pic.className = 'scenery custom29';
    pic.alt = '';
    intro.append(pic);
  }
  const hour = new Date().getHours();
  intro.dataset.light = hour < 6 || hour >= 21 ? 'night' : hour < 9 || hour >= 18 ? 'gold' : 'day';
  if (root.dataset.power === 'normal' && skyEnabled(pref)) {
    const effect = document.createElement('span');
    effect.className = 'effects29';
    intro.append(effect);
  }
  const event = plan.events
    .filter((x) => x.start >= today())
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  const trip = plan.vacations
    .filter((x) => x.status !== 'rejected' && x.end >= today() && (x.travel || x.type === 'trip'))
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  const f = trip?.finance;
  const target = f?.limit ?? Object.values(trip?.budget ?? {}).reduce((a, b) => a + b, 0);
  const progress = target && f ? Math.round(Math.min(1, f.saved / target) * 100) : null;
  intro.querySelector('.intro-main').insertAdjacentHTML(
    'beforeend',
    `<div class="next29">
    ${event ? `<small>${h('nextEvent')} · ${e(event.title)} · ${event.start}</small>` : ''}
    ${progress != null ? `<small>${h('tripSaving')} · ${progress}% <progress max="100" value="${progress}"></progress></small>` : ''}</div>`,
  );
}
export function design({ state, save, open, pref, paint, print }) {
  const options = (k, keys) =>
    `<label>${h(k)}<select name="${k}">${keys.map((key) => `<option value="${key}" ${pref(k) === key ? 'selected' : ''}>${h(key)}</option>`).join('')}</select></label>`;
  const check = (key, name = key, checked = pref(key) === '1') =>
    `<label class="inline"><input name="${key}" type="checkbox" ${checked ? 'checked' : ''}>${h(name)}</label>`;
  open(
    t('design'),
    `<form id="design29"><div class="grid29">${options('skin', ['default29', ...Object.keys(colors)])}${options('density', ['comfort', 'compact', 'immersive'])}
    ${check('motion', 'motion', skyEnabled(pref))}${check('power')}</div><h3>${h('navigation')}</h3>
    <div class="grid29">${links.map((id, i) => check('nav-' + id, names[i], pref('nav-' + id) !== '0')).join('')}</div>
    <p>${h('photoHelp')}</p><label>${h('photo29')}<input type="file" name="picture" accept="image/*"></label>
    ${state.banner ? check('clear29') : ''}<p role="alert"></p>
    <div class="quickline"><button class="primary">${h('save')}</button>${['A4', 'A3'].map((k) => `<button class="secondary" type="button" data-paper="${k}">${h('print')} ${k}</button>`).join('')}</div></form>`,
  );
  const form = $('#design29');
  form.onclick = (ev) => {
    if (!ev.target.dataset.paper) return;
    const css = document.createElement('style');
    css.textContent = '@page{size:' + ev.target.dataset.paper + ' landscape;margin:8mm}';
    document.head.append(css);
    try {
      print();
    } finally {
      css.remove();
    }
  };
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const d = new FormData(form);
    try {
      const banner = d.get('picture').size
        ? await (await import('./localMedia.js')).picture(d.get('picture'))
        : d.has('clear29')
          ? undefined
          : state.banner;
      if (!form.isConnected) return;
      for (const k of ['skin', 'density']) pref(k, d.get(k));
      for (const k of ['power', 'motion', ...links.map((x) => 'nav-' + x)]) pref(k, d.has(k) ? '1' : '0');
      if (banner !== state.banner) save({ banner });
      else {
        $('#dialog').close();
        paint();
      }
    } catch {
      form.querySelector('[role=alert]').textContent = t('kitError');
    }
  };
}
export function zoom(pref) {
  const root = $('#planning');
  const current = () => Math.min(140, Math.max(80, Number(pref('zoom29')) || 100));
  const controls = root.querySelector('.move-controls');
  controls.insertAdjacentHTML(
    'beforeend',
    `<div class="quickline"><button class="secondary" aria-label="${h('zoomOut')}" type="button">−</button><output></output><button aria-label="${h('zoomIn')}" class="secondary" type="button">+</button></div>`,
  );
  const row = controls.lastElementChild;
  const display = () => {
    row.querySelector('output').textContent = current() + '%';
    root.querySelectorAll('.months,.weekly,.gantt>div').forEach((x) => (x.style.zoom = current() / 100));
  };
  row.onclick = (ev) => {
    if (ev.target.tagName === 'BUTTON') {
      pref('zoom29', String(current() + (ev.target === row.firstElementChild ? -10 : 10)));
      display();
    }
  };
  display();
}
