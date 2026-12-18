import {currencies,categories} from '../modules/finance.js';
import { native, shareFile } from '../modules/mobile.js';
import { h, t, e, money } from '../ui.js?v=31';
import { today, add } from '../modules/dates.js';
import { amounts, estimate, distance, csvRows, split, receiptDetails } from '../modules/tripKit.js';
import { picture, scan } from './localMedia.js';
import { pack, unpack } from '../modules/vault.js';

const input = (k, type = 'text', v = '', attr = 'required') =>
  `<label>${h(k)}<input name="${k}" type="${type}" value="${e(v)}" maxlength="245" ${attr}></label>`;
const num = (k, v = 0) => input(k, 'number', v, 'required min="0" max="1000000000" step="0.01"');
const choose = (k, options) =>
  `<label>${h(k)}<select name="${k}">${options.map((a) => `<option value="${a}">${h(a)}</option>`).join('')}</select></label>`;
const submit = (key = 'save') => `<button class="primary">${h(key)}</button>`;
const btn = (a, k, i = '') =>
  `<button type="button" class="secondary" data-kit="${a}" data-index="${i}">${h(k)}</button>`;
const form = (id, html, key) => `<form id="${id}" class="grid29">${html}${submit(key)}</form>`;
const section = (heading, body) => `<details><summary>${h(heading)}</summary>${body}</details>`;
const file = (k, accept) => input(k, 'file', '', `required accept="${accept}"`);
const secret = input('backupPassword', 'password', '', 'minlength="12" required autocomplete="off"');
let world;
async function destinations(kit, root) {
  world ??= await (await fetch(new URL('../../data/world.json', import.meta.url))).json();
  const names = new Intl.DisplayNames(document.documentElement.lang, { type: 'region' });
  const visited = new Set(kit.places.filter((p) => p.visited).map((p) => p.country));
  const options = Object.keys(world).sort((a, b) => names.of(a).localeCompare(names.of(b)));
  root.querySelector('#map29').innerHTML =
    `<svg role="img" aria-label="${h('visited')}" viewBox="0 0 1080 540">${options.map((c) => `<path fill="${visited.has(c) ? 'var(--accent)' : '#b9cfe6'}" stroke="white" d="${world[c]}"><title>${e(names.of(c))}</title></path>`).join('')}</svg>
    <p>${h('visited')} · ${visited.size} · ${[...visited].map((c) => e(names.of(c))).join(' · ')}</p>`;
  root.querySelector('[name=country]').innerHTML = options
    .map((c) => `<option value="${c}" ${c === 'FR' ? 'selected' : ''}>${e(names.of(c))}</option>`)
    .join('');
}
function places(kit) {
  return `<div class="plans29">${kit.places
    .map((p, i) => ({ p, i, ...estimate(p) }))
    .sort((a, b) => Number(b.p.star) - Number(a.p.star) || a.total - b.total)
    .map(
      ({ p, i, total, budget }) => `<article>
    <h3>${e(p.destination)} · ${e(p.country)}</h3><strong>${money(total)}</strong>
    ${Object.entries(budget)
      .map(([k, v]) => `<p>${h(k)} · ${money(v)}</p>`)
      .join('')}
    <div class="quickline">${btn('star', p.star ? 'unstar' : 'star', i)}${btn('visited', p.visited ? 'unvisit' : 'visited', i)}${btn('use', 'newTrip', i)}${btn('drop', 'remove', i)}</div></article>`,
    )
    .join('')}</div>
    ${section(
      'newPlace',
      form(
        'road',
        ['latA', 'lonA', 'latB', 'lonB'].map((k) => input(k, 'number', '', 'step="any" required')).join(''),
        'straight',
      ) +
        form(
          'place',
          input('destination') +
            `<label>${h('country29')}<select name="country" required></select></label>` +
            choose('style29', ['sea', 'snow', 'city29']) +
            amounts.map((k) => num(k)).join(''),
        ),
    )}
    <div id="map29"></div>`;
}
function docs(kit) {
  return `<p>${h('docsHelp')}</p>${form('paper', input('name') + input('until', 'date') + file('file', '.pdf,image/jpeg,image/png') + secret)}
    ${kit.docs
      .map(
        (
          d,
          i,
        ) => `<article><b>${e(d.name)}</b> · ${e(d.until)} ${d.until <= add(today(), 90) ? h('until') : ''}
      ${form('unlockDoc' + i, secret + btn('docDrop', 'remove', i), 'unlock')}</article>`,
      )
      .join('')}`;
}
function expenses(j, root) {
  const area = root.querySelector('#expenses29');
  const paint = (start, end) =>
    j.ledger
      .slice(start, end)
      .map(
        (x, i) => `<div class="expense29">
    <span title="${e(x.payer + ' · ' + x.name)}">${e(x.payer)} · ${e(x.name)} ${e(x.date)} ${x.currency?e(x.original+' '+x.currency):''}</span><b>${money(x.amount)}</b> ${btn('ledger', 'remove', start + i)}</div>`,
      )
      .join('');
  if (j.ledger.length <= 40) {
    area.innerHTML = paint(0, j.ledger.length);
    return;
  }
  area.tabIndex = 0;
  area.className = 'scroll29';
  const frame = document.createElement('div');
  frame.style.height = j.ledger.length * 64 + 'px';
  area.append(frame);
  let first = -1;
  area.onscroll = () => {
    const n = Math.max(0, Math.floor(area.scrollTop / 64) - 6);
    if (first === n || frame.contains(document.activeElement)) return;
    first = n;
    frame.style.paddingTop = n * 64 + 'px';
    frame.innerHTML = paint(n, n + 20);
  };
  area.onfocusout = () => requestAnimationFrame(area.onscroll);
  area.onscroll();
}

function book(v, j, state) {
  const names = state.family.filter((p) => v.members.includes(p.id)).map((p) => p.name);
  const bill = split(j.ledger, names);
  const planned = Object.values(v.budget ?? {}).reduce((a, b) => a + b, 0);
  const goal = v.finance?.limit ?? planned;
  const months = Math.max(1, Math.ceil((Date.parse(v.start) - Date.parse(today())) / 2629800000));
  const needed = Math.max(0, goal - (v.finance?.saved ?? 0) - bill.paid);
  const list = (key, items) =>
    items
      .map((x, i) => ({ x, i }))
      .sort((a, b) => (a.x.date ?? '').localeCompare(b.x.date ?? ''))
      .map(
        ({ x, i }) =>
          `<div class="quickline"><label class="inline"><input type="checkbox" data-checked="${key}" value="${i}" ${x.done ? 'checked' : ''}>${e(x.date ?? '')} ${e(x.name ?? x.label)}</label>${btn(key, 'remove', i)}</div>`,
      )
      .join('');
  return `<p>${e(v.start)} → ${e(v.end)} · ${e(v.travel?.destination)}</p>
    <div class="gallery29">${j.photos.map((src, i) => `<figure><img loading="lazy" src="${e(src)}" alt="${e(v.title)}">${btn('photos', 'remove', i)}</figure>`).join('')}</div>
    ${form('addPhoto', file('photo29', 'image/*'), 'add')}
    ${section('dailyRoute', (v.travel?.stops ?? []).map((x) => `<p>${e(x.when)} · ${e(x.hour)} ${e(x.description)}</p>`).join('') + list('days', j.days) + form('addDay', input('date', 'date', v.start, `min="${v.start}" max="${v.end}" required`) + input('name'), 'add'))}
    ${section('packing', list('tasks', j.tasks) + form('autoPack', choose('style29', ['auto29', 'sea', 'snow', 'city29']) + choose('season29', ['auto29', 'warm29', 'cold29']), 'generate29') + form('packItem', `<label>${h('name')}<select name="member">${names.map((n) => `<option>${e(n)}</option>`).join('')}</select></label>` + input('name'), 'add'))}
    <h3>${h('ledger')}</h3><p>${h('ledgerHelp')}</p>
    <p>${h('limit')} ${money(goal)} · ${h('actual')} ${money(bill.paid)} · ${h('monthlyGoal')} ${money(needed / months)}</p>
    ${bill.paid > goal ? `<p role="alert">${h('overCap')} +${money(bill.paid - goal)}</p>` : ''}
    ${form('cost29', input('payer', 'text', names[0]) + input('name') + num('amount29') + '<label>'+h('costs')+'<select name="category33">'+['otherCost',...categories.filter(k=>k!=='otherCost')].map(k=>'<option value="'+k+'">'+h(k)+'</option>').join('')+'</select></label>' +
        input('date','date',today()) + '<label>'+h('currency')+'<select name="currency33">'+currencies.map(c=>'<option '+(c===(state.currency??'EUR')?'selected':'')+'>'+c+'</option>').join('')+'</select></label>' +
        '<label>× → '+e(state.currency??'EUR')+'<input type="number" step="any" name="rate33" min="0.00000001" max="1000000" required value="1" readonly><small id="rateDate33"></small></label>', 'add')}
    ${section('ocr29', form('ocr', file('file', 'image/*'), 'scan29') + '<output id="text29"></output>')}
    ${section('csv29', '<p>' + h('csvHelp') + '</p>' + form('csv29', file('file', '.csv'), 'import'))}
    <div id="expenses29" aria-label="${h('ledger')}"></div>
    ${bill.rows.map((x) => `<p>${e(x.name)} · ${money(x.paid)} / ${money(x.share)}</p>`).join('')}
    ${bill.transfers.map((x) => `<p>${e(x.from)} → ${e(x.to)} · ${money(x.amount)}</p>`).join('')}
    ${btn('actual', 'post29')}`;
}
export function kitPanel({ state, save, open, edit }, tab = 'places', index = 0) {
  const kit = structuredClone(state.kit ?? { places: [], docs: [], journals: [] });
  const trips = state.vacations.filter((v) => v.status !== 'rejected');
  const v = trips[index];
  const j =
    v &&
    (kit.journals.find((x) => x.id === v.id) ?? { id: v.id, photos: [], tasks: [], days: [], ledger: [] });
  const content =
    tab === 'places'
      ? places(kit)
      : tab === 'docs'
        ? docs(kit)
        : v
          ? `<select id="bookSelect" aria-label="${h('travel')}">${trips.map((x, i) => `<option value="${i}" ${i === index ? 'selected' : ''}>${e(x.title)} · ${x.start}</option>`).join('')}</select>${book(v, j, state)}`
          : btn('trip', 'newTrip');
  open(
    t('kit29'),
    `<div class="lab29" id="kit29"><nav class="quickline">${['places', 'journal', 'docs'].map((k) => btn('tab', k, k)).join('')}</nav><p role="alert"></p>${content}</div>`,
  );
  const root = document.querySelector('#kit29'),
    error = root.querySelector('[role=alert]');
  if (tab === 'journal' && j) expenses(j, root);
  if (tab === 'places') destinations(kit, root).catch(() => (error.textContent = t('actionError')));
  const again = (k = tab, i = index) => kitPanel({ state, save, open, edit }, k, i);
  function persist(extra = {}) {
    if (!root.isConnected || !root.closest('dialog')?.open) return;
    const pos = root.parentElement.scrollTop;
    const opened = [...root.querySelectorAll('details')].map((x) => x.open);
    if (tab === 'journal' && j && !kit.journals.includes(j)) kit.journals.push(j);
    const patch = { kit, ...extra };
    save(patch, false);
    state = { ...state, ...patch };
    again();
    document.querySelectorAll('#kit29 details').forEach((el, i) => (el.open = opened[i]));
    document.querySelector('#dialog').scrollTop = pos;
  }
  function rate33(){
    const form=root.querySelector('#cost29'),c=form.elements.currency33.value,base=state.currency??'EUR';
    const rate=form.elements.rate33;
    rate.readOnly=c===base;
    rate.value=rate.readOnly?'1':'';
    root.querySelector('#rateDate33').textContent='';
    if(!rate.readOnly)try{
      const data=JSON.parse(localStorage.getItem('escale-rate:'+c+base));
      const inverse=JSON.parse(localStorage.getItem('escale-rate:'+base+c));
      if(data?.rate>0||inverse?.rate>0){
        rate.value=data?.rate>0?data.rate:1/inverse.rate;
        root.querySelector('#rateDate33').textContent=t('cache')+' · '+(data?.date??inverse.date);
      }
    }catch{}
  }
  root.onchange = (ev) => {
    if(ev.target.name==='currency33')rate33();
    const x = ev.target;
    if (x.id === 'bookSelect') again(tab, Number(x.value));
    if (x.dataset.checked) {
      j[x.dataset.checked][x.value].done = x.checked;
      persist();
    }
  };
  root.onclick = (ev) => {
    const { kit: a, index: i } = ev.target.dataset;
    if (!a) return;
    if (a === 'tab') return again(i, index);
    if (a === 'trip') return edit('vacations', { type: 'trip' });
    const p = kit.places[i];
    if (a === 'use')
      return edit('vacations', {
        title: p.destination,
        type: 'trip',
        budget: estimate(p).budget,
        travel: { destination: p.destination },
      });
    if (a === 'actual') {
      if (!confirm(t('post29') + ' ?')) return;
      return persist({
        vacations: state.vacations.map((x) =>
          x.id === v.id ? { ...x, actual: split(j.ledger, []).paid } : x,
        ),
      });
    }
    if (['star', 'visited'].includes(a)) p[a] = !p[a];
    else if (confirm(t('remove') + ' ?')) {
      if (a === 'drop') kit.places.splice(i, 1);
      else if (a === 'docDrop') kit.docs.splice(i, 1);
      else j[a].splice(i, 1);
    } else return;
    persist();
  };
  root.onsubmit = async (ev) => {
    ev.preventDefault();
    const f = ev.target,
      d = Object.fromEntries(new FormData(f)),
      id = f.id;
    root.inert = true;
    error.textContent = t('loading');
    try {
      if (id === 'road') {
        root.querySelector('[name=distance]').value = distance(Object.values(d).map(Number));
        return;
      } else if (id === 'place') {
        kit.places.push({
          ...d,
          ...Object.fromEntries(amounts.map((k) => [k, Number(d[k])])),
          star: false,
          visited: false,
          style29: d.style29 === 'city29' ? 'city' : d.style29,
        });
      } else if (id === 'paper') {
        if (
          !d.file.size ||
          d.file.size > 3000000 ||
          !['application/pdf', 'image/jpeg', 'image/png'].includes(d.file.type)
        )
          throw Error();
        const data = await new Promise((ok, fail) => {
          const reader = new FileReader();
          reader.onload = () => ok(reader.result);
          reader.onerror = fail;
          reader.readAsDataURL(d.file);
        });
        kit.docs.push({
          name: d.name,
          until: d.until,
          box: await pack({ file: d.file.name, data }, d.backupPassword),
        });
      } else if (id.startsWith('unlockDoc')) {
        const doc = await unpack(kit.docs[Number(id.slice(9))].box, d.backupPassword);
        if (
          !root.isConnected ||
          !root.closest('dialog')?.open ||
          !/^data:(application\/pdf|image\/(png|jpeg));base64,/.test(doc.data)
        )
          throw Error();
        if (native) {
          const extension = doc.data.startsWith('data:application/pdf') ? 'pdf'
            : doc.data.startsWith('data:image/png') ? 'png' : 'jpg';
          const bytes = Uint8Array.from(atob(doc.data.split(',')[1]), c => c.charCodeAt(0));
          await shareFile('Escale-document-' + Date.now() + '.' + extension, new Blob([bytes]));
        } else {
          const a = document.createElement('a');
          a.download = doc.file;
          a.href = doc.data;
          a.click();
        }
        f.reset();
        return;
      } else if (id === 'addPhoto') j.photos.push(await picture(d.photo29));
      else if (id === 'addDay') j.days.push({ ...d, done: false });
      else if (id === 'packItem') j.tasks.push({ label: d.member + ' · ' + d.name, done: false });
      else if (id === 'autoPack') {
        const place = v.travel?.destination || v.title;
        const style =
          d.style29 !== 'auto29'
            ? d.style29
            : (kit.places.find((p) => p.destination === place)?.style29 ??
              (/ski|alpe|mountain/i.test(place)
                ? 'snow'
                : /plage|beach|djerba|bali|nice/i.test(place)
                  ? 'sea'
                  : 'city'));
        const cold =
          d.season29 === 'cold29' ||
          (d.season29 === 'auto29' && [11, 12, 1, 2, 3].includes(Number(v.start.slice(5, 7))));
        for (const m of state.family.filter((p) => v.members.includes(p.id)))
          for (const k of [
            'papers29',
            cold ? 'coat29' : 'hat29',
            style === 'sea' ? 'swim29' : style === 'snow' ? 'gloves29' : 'shoes29',
          ]) {
            const label = m.name + ' · ' + t(k);
            if (!j.tasks.some((x) => x.label === label)) j.tasks.push({ label, done: false });
          }
      } else if (id === 'csv29') {
        if (d.file.size > 500000) throw Error();
        const rows = csvRows(await d.file.text());
        if (!confirm(t('import') + ' · ' + rows.length + ' ?')) return;
        j.ledger.push(...rows);
      } else if (id === 'ocr') {
        const text = await scan(d.file);
        root.querySelector('#text29').textContent = text;
        const r=receiptDetails(text),cost=root.querySelector('#cost29');
        cost.elements.amount29.value=r.amount??'';
        cost.elements.name.value=r.merchant;
        cost.elements.date.value=r.date;
        cost.elements.currency33.value=r.code||state.currency||'EUR';
        rate33();
        cost.scrollIntoView({block:'center'});
        return;
      } else if (id === 'cost29') j.ledger.push({ payer: d.payer, name: d.name, date:d.date,category:d.category33,currency:d.currency33,original:+d.amount29,rate:+d.rate33,amount:Math.round(Number(d.amount29)*Number(d.rate33)*100)/100 });
      persist();
    } catch {
      error.textContent = t('kitError');
      error.scrollIntoView();
    } finally {
      root.inert = false;
      if (error.textContent === t('loading')) error.textContent = '';
    }
  };
}
