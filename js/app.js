import {deck,enhancements} from './components/deck36.js';
import {account} from './modules/allowance.js';
import {tools,help,wizard,widgets} from './components/workspace.js';
import {financePanel,bindFinance,exportExpenses,party} from './components/finance.js';
import {comparison} from './components/insights.js?v=31';
import {native,shareFile} from './modules/mobile.js';
import {religiousDates,fetchJewishDates,traditions} from './modules/religious.js';
import {add,bounds,overlaps,today,valid,weekday} from './modules/dates.js';
import {fetchHolidays,holidays} from './modules/holidays.js';
import {fetchSchool} from './modules/school.js';
import {optimize} from './modules/optimizer.js';
import {download,readCache,toCSV,toICS,validate,writeCache} from './modules/storage.js';
import {calendar, dayIndex,layers} from './components/calendar.js?v=38';
import {balances,recommendations} from './components/recommendations.js?v=31';
import {timeline} from './components/timeline.js?v=31';
import {collections,eventForm,preview,readEvent} from './components/eventForm.js?v=31';
import {memberForm,readSettings,settings,zoneName} from './components/settings.js?v=31';
import {button,e,format,h,icon,locale,officialName,range,t,uid} from './ui.js?v=31';

import {calculate} from './modules/runPlans.js';
import * as vault from './modules/vault.js';
import {privacy,startVault,lockTimer} from './components/privacy.js';
import {decorate,design,zoom} from './components/design.js';
import {hero,mini,shortcuts} from './components/studio.js';
let introContext,initial,planRequest=0,lastState,lastLocale,loadTime=0,renderTime=0;
import {offline,restrict} from './modules/network39.js';
const snapshots=()=>vault.current().copies;
function archive(plan){
  const home=vault.current();
  home.copies=[{date:Date.now(),plan:structuredClone(plan)},...home.copies].slice(0,Math.max(1,Math.min(30,Number(preference('keep38'))||5)));
}
const stop=()=>{sync?.abort();sync=null;ui.loading=false;};
const withZones=plan=>({...plan,zones:localData.schoolHolidays?.[plan.year]??{}});

import {dashboard,comparisons} from './components/dashboard.js?v=31';
let plans,planState,problems=[];
import {journal,atlas,travelBoard,travelRow} from './components/travel.js?v=31';
import {calendarDialog,reminderCenter} from './components/integrations.js?v=31';
import {mobileNav,searchDialog} from './components/explore.js?v=31';
import {reschedule} from './modules/explore.js';
let searchable;
function reportFailure(){
  const target=document.getElementById('toast');
  if(target)target.textContent=t('actionError');
}
window.addEventListener('error',reportFailure);
window.addEventListener('unhandledrejection',reportFailure);
const $ = selector => document.querySelector(selector);
const dialog = $('#dialog');
const renderComparison=comparison($('#compare'),comparisonYear);
const bus = new EventTarget();
const ui = {religious:new Map(),view:'year',month:0,layers:new Set(layers),expanded:false,loading:false};
const past = [], future = [];
let language='fr', languageRequest=0;
let saveFailed=false;
let state, localData, options, index, active, sync, toastTimer, drag;
const notice = message => {
  if(!$('#toast'))return;
  $('#toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>$('#toast')?.replaceChildren(),6000);
};

function preference(key, value) {
  try {
    if (value === undefined) return localStorage.getItem('escale-pref:'+key);
    localStorage.setItem('escale-pref:'+key,value);
  } catch { /* Preferences still apply in the current session. */ }
}

const reminders=reminderCenter(()=>state,preference,notice);
navigator.serviceWorker?.addEventListener('message',event=>{
  if(event.data==='escale-agenda') $('#agenda').scrollIntoView();
});

async function changeLanguage(next) {
  const request = ++languageRequest;
  try {
    if (!await locale(next,()=>request===languageRequest)) return;
    language=next;
    preference('language',next);
    document.title=t('pageTitle');
    document.querySelectorAll('[data-text]').forEach(node=>node.textContent=t(node.dataset.text));
    if (state) render();
  } catch {
    if (!state) throw Error('locale');
    if (request===languageRequest) notice(t('languageFailed'));
  }
}

function religiousData() {
  const next={};
  for (const tradition of traditions.filter(key=>ui.layers.has(key))) {
    const key=state.year+':'+tradition;
    if (!ui.religious.has(key)) {
      const cache=tradition==='jewish' ? readCache('observances:'+key) : null;
      const rows=cache?.rows ?? religiousDates(state.year,tradition);
      ui.religious.set(key,{rows,source:cache?.rows?'cache':'computed',timestamp:cache?.timestamp});
    }
    next[tradition]=ui.religious.get(key);
  }
  return next;
}

async function refreshReligious(force=false) {
  const year=state.year;
  const key=year+':jewish';
  const current=religiousData().jewish;
  if (!current || ui.religiousRequest || !force && current.timestamp && Date.now()-current.timestamp<86400000) return;
  const request={year};
  ui.religiousRequest=request;
  render();
  try {
    const rows=await fetchJewishDates(year,AbortSignal.timeout(6500));
    const timestamp=Date.now();
    writeCache('observances:'+key,rows,timestamp);
    ui.religious.set(key,{rows,source:'hebcal',timestamp});
  } catch {
    ui.religious.set(key,{...current,offline:true});
  } finally {
    if (ui.religiousRequest===request) ui.religiousRequest=null;
    if (state.year===year) render();
    else if (ui.layers.has('jewish')) refreshReligious();
  }
}

function regionalSchool(planner) {
  if(planner.customArea)return null;
  const key = planner.zone === 'DROM' ? planner.territory ?? 'guadeloupe' : planner.zone;
  return localData.regionalSchool?.[planner.year]?.[key];
}

function baseline(state) {
  if(state.customArea)return {holidays:[],schoolHolidays:[],synced:0,sources:{holidays:'manual',schoolHolidays:'manual'}};
  const territory = state.zone==='DROM' ? state.territory ?? 'guadeloupe' : state.region ?? 'metropole';
  const holidayRows = territory==='metropole' ? localData.holidays?.[state.year] : null;
  const schoolRows = regionalSchool(state)?.periods ?? localData.schoolHolidays?.[state.year]?.[state.zone];
  return {holidays:holidayRows ?? holidays(state.year,territory),schoolHolidays:schoolRows ?? [],synced:0,
    sources:{holidays:holidayRows?'local':'computed',schoolHolidays:schoolRows?'local':'missing'}};
}
let tipWorker,tipTimer;
function scheduleTips(plan) {
  clearTimeout(tipTimer);
  tipWorker?.terminate();
  tipWorker=null;
  if(preference('power')==='1'||!globalThis.Worker||(!plan.vacations.length&&!plan.studio33?.vouchers?.length))return;
  const trigger=$('[data-action="intelligence31"]');
  tipTimer=setTimeout(()=>{
    if(!trigger?.isConnected||document.hidden)return;
    try{
      const worker=new Worker(new URL('./modules/worker33.js',import.meta.url),{type:'module'});
      tipWorker=worker;
      worker.onerror=ev=>{ev.preventDefault();worker.terminate()};
      worker.onmessage=({data:{review,warnings}})=>{
        worker.terminate();
        if(!trigger.isConnected||tipWorker!==worker)return;
        const move=review.moves[0];
        if(move)trigger.append(' · +'+(move.after-move.before)+' '+t('daysLabel33'));
        if(review.alerts.length)trigger.append(' · ⚠ '+review.alerts.length);
        if(warnings)$('[data-action="wallet33"]')?.append(' · ⚠ '+warnings);
      };
      // Never send photos, documents, conversations or receipt images to the worker.
      const {kit,banner,calendars,studio33,...base}=plan;
      const journals=kit?.journals.map(j=>({id:j.id,ledger:j.ledger.map(x=>({amount:x.amount}))}))??[];
      worker.postMessage({plan:base,background:{journals,vouchers:studio33?.vouchers??[]}});
    }catch{tipWorker?.terminate()}
  },800);
}
let suggestionWorker;
function suggestions(plan) {
  suggestionWorker?.terminate();
  if(!globalThis.Worker)return optimize(plan);
  const {kit,banner,calendars,...input}=plan;
  try {
    const worker=suggestionWorker=new Worker(new URL('./modules/suggestions36.js',import.meta.url),{type:'module'});
    const finish=result=>{
      worker.terminate();
      if(worker!==suggestionWorker||!document.querySelector('#sidebar')||!state)return;
      options=result;
      $('#sidebar').innerHTML=recommendations(state,options,ui.expanded)+balances(state);
      deck(searchable,preference,options);
    };
    worker.onmessage=event=>finish(event.data);
    worker.onerror=event=>{event.preventDefault();finish(optimize(input))};
    worker.postMessage(input);
    return [];
  }catch{return optimize(plan)}
}

function render() {
  if(!$('#planning'))return;
  const started=performance.now();
  const focus = document.activeElement;
  const focusKey = focus?.dataset.date ? '[data-date="'+focus.dataset.date+'"]'
    : focus?.dataset.action ? '[data-action="'+focus.dataset.action+'"]'
    : focus?.dataset.layer ? '[data-layer="'+focus.dataset.layer+'"]'
    : focus?.dataset.view ? '[data-view="'+focus.dataset.view+'"]' : null;
  document.documentElement.dataset.theme = state.theme ?? 'light';
  Object.assign(document.documentElement.dataset,{palette:state.palette??'ocean',size:state.textSize??'normal',currency:state.currency??'EUR'});
  const regional = state.mode === 'file' ? null : regionalSchool(state);
  const calendarState = {...withZones(state),schoolPending:regional?.pending,religious:religiousData()};
  if (state.mode==='internet') {
    for (const section of ['holidays','schoolHolidays']) calendarState[section]=state[section].map(item=>({...item,name:officialName(item.name)}));
  }
  searchable=calendarState;
  if(state!==lastState||language!==lastLocale){
    lastState=state;lastLocale=language;
    options=suggestions(calendarState);
  }
  index = dayIndex(calendarState);
  const zone = state.customArea||zoneName(state.zone,state.territory);
  $('#header').innerHTML = `<div class="topbar"><a class="brand" href="#main"><img class="brand-icon" src="./assets/escale.svg?v=14" width="43" height="43" alt=""><span>Escale<small>${h('brandSubtitle')} · v3.9.0</small></span></a>
  <nav aria-label="${h('navigation')}"><a href="#planning" class="nav-current">${icon('calendar')}${h('calendar')}</a><a href="#overview" id="overview-link">${icon('compass')}${h('dashboard')}</a><a href="#ponts">${icon('sparkle')}${h('navBridges')}</a><a href="#travel">${h('travel')}</a><a href="#agenda">${icon('list')}${h('agenda')}</a>${native?'':`<a href="#downloads">${icon('download')}${h('downloads')}</a>`}</nav>
  <div class="header-actions">${button('search','search','search','icon-button desktop-search',true)}<div class="language-switch" role="group" aria-label="${h('language')}">${['fr','en','es'].map(code=>`<button type="button" lang="${code}" data-action="language-${code}" aria-pressed="${code===language}">${code.toUpperCase()}</button>`).join('')}</div><button type="button" data-action="export" class="secondary" aria-label="${h('export')}" title="${h('export')}">${icon('download')}${h('export')}</button>${button('settings','settings','settings','icon-button',true)}</div></div>`;
  const mobile=$('#mobile-nav');
  mobile.innerHTML=mobileNav();
  mobile.setAttribute('aria-label',t('navigation'));

  mobile.querySelector('[href="#overview"]').onclick=()=>$('#overview>details').open=true;
  const intro = $('#intro');
  problems=tools(state,preference);
  shortcuts(state,preference);
  updateNav();
  intro.dataset.day=today();
  const season=['winter','spring','summerBanner','autumn'][Math.floor((Number(today().slice(5,7))%12)/3)];
  intro.dataset.season=season;
  const introKey = [today(),season,state.year,zone,language,state.headline,JSON.stringify(state.vacations)].join('|');
  if (introContext !== introKey) {
    introContext = introKey;
    intro.innerHTML = hero(state,season,zone)+`
  <div class="intro-actions"><div class="year-switch">${button('previous-year','previousYear','left','icon-button',true)}<strong>${state.year}</strong>${button('next-year','nextYear','right','icon-button',true)}</div>${button('create-leave','newPlan','plus','primary')}</div>`;
  }
  const overview=$('#overview');
  const expanded=$('#overview>details')?.open ?? location.hash==='#overview';
  const draft=overview.dataset.year===String(state.year) && overview.dataset.dirty ? new FormData($('#annual-form')) : null;
  const fillOverview=()=>{
    overview.innerHTML=dashboard(calendarState,true);
    widgets(overview,preference);
  };
  if(expanded||draft||planState===state&&plans){
    fillOverview();
    overview.firstElementChild.open=expanded;
  }else{
    overview.innerHTML=`<details><summary><span>${icon('compass')} ${h('dashboard')} · ${state.year}</span><span>${h('annualPlan')} ↓</span></summary></details>`;
    overview.firstElementChild.ontoggle=ev=>{
      if(!ev.target.isConnected||!ev.target.open)return;
      const focus=ev.target.contains(document.activeElement);
      fillOverview();
      if(focus)overview.querySelector('summary').focus({preventScroll:true});
    };
  }
  overview.dataset.year=state.year;
  $('#overview-link').onclick=()=>$('#overview>details').open=true;
  if (draft) {
    for(const field of $('#annual-form').elements) {
      if(field.type==='checkbox') field.checked=draft.has(field.name);
      else if(field.name) field.value=draft.get(field.name);
    }
  } else delete overview.dataset.dirty;
  if (planState===state && plans) $('#comparisons').innerHTML=comparisons(plans,state);
  renderComparison(calendarState);
  drawCalendar(calendarState,regional);
  $('#sidebar').innerHTML = recommendations(state,options,ui.expanded)+balances(state);
  $('#agenda').innerHTML = timeline(calendarState);
  reminders.update();
  $('#travel').innerHTML=travelBoard(state,false);
  renderTime=performance.now()-started;
  if (!native) {
    const release = 'https://github.com/alain-cloud/escale-vacances/releases/download/v3.6.0/';
    const downloads = $('#downloads');
    downloads.hidden=false;
    downloads.innerHTML = `<div class="section-head"><h2 id="downloads-title">${h('downloads')} · v3.6.0</h2></div>
      <div class="download-grid">
        <article class="download-card"><h3>Android</h3><p>${h('downloadAndroidHelp')}</p><a class="primary" href="${release}Escale-Android.apk">${icon('download')}${h('downloadApk')}</a></article>
        <article class="download-card"><h3>iPhone / iPad</h3><p>${h('installIosHelp')}</p><a class="secondary" href="${release}Escale-iOS-Simulator-arm64.zip">${icon('download')}${h('downloadIosSimulator')}</a><small>${h('iosSimulatorHelp')}</small></article>
      </div>`;
  }
  for(const id of ['compare','travel','agenda','sidebar','downloads']){
    const hidden=state.hiddenSections?.includes(id)||id==='downloads'&&native;
    $('#'+id).hidden=!!hidden;
    const anchor=id==='sidebar'?'ponts':id;
    document.querySelectorAll('nav a[href="#'+anchor+'"]').forEach(a=>a.hidden=!!hidden);
  }
  decorate(state,preference);
  deck(calendarState,preference,options);
  scheduleTips(calendarState);
  $('#source').innerHTML = `<div class="source-copy"><span class="sync-light ${ui.loading?'pulse':''}"></span><div role="status">${ui.loading ? h('loading') : h('sourceLine',{holidays:t(state.sources?.holidays ?? state.mode ?? 'manual'),school:t(state.sources?.schoolHolidays ?? state.mode ?? 'manual')})}
  ${state.synced && !ui.loading ? '<small>'+h('synced',{date:new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'}).format(state.synced)})+'</small>' : ''}</div></div>
  <div class="source-actions">${state.mode==='manual' ? button('manage','manageDates',null,'secondary') : state.mode==='file' ? button('import','import','download','secondary') : button('refresh','refresh','refresh','secondary')}
  ${button('undo','undo','undo','icon-button',true)}${button('redo','redo','redo','icon-button',true)}</div>`;
  $('[data-action="undo"]').disabled = !past.length;
  $('[data-action="redo"]').disabled = !future.length;
  if (state.mode==='internet') $('[data-action="refresh"]').disabled = ui.loading;
  if (focusKey && !dialog.open && !focus.isConnected) $(focusKey)?.focus({preventScroll:true});
}
function drawCalendar(calendarState=searchable,regional=state.mode==='file'?null:regionalSchool(state)){
  const planning=$('#planning'),old=planning.querySelectorAll('.months .month');
  const incremental=ui.view==='year'&&old.length===12;
  const html=calendar(calendarState,ui,index,incremental);
  // Retain unchanged month nodes and keyboard focus while editing the annual grid.
  if(incremental){
    const template=document.createElement('template');template.innerHTML=html;
    template.content.querySelectorAll('.months .month').forEach(m=>{
      old[+m.querySelector('[data-month]').dataset.month].replaceWith(m);
    });
    const grid=planning.querySelector('.months');
    template.content.querySelector('.months').remove();
    while(grid.previousSibling)grid.previousSibling.remove();
    grid.before(template.content);
  }else planning.innerHTML=html;
  if ($('#mini')) mini(state,ui,index,date=>{
    ui.focus=date;ui.view='month';drawCalendar();
    document.querySelector('[data-date="'+date+'"]')?.focus();
  });
  $('#planning').classList.toggle('moving',!!ui.moving);
  $('#planning .section-head').insertAdjacentHTML('afterend',`<div class="move-controls">
    <button class="secondary" type="button" data-action="move" aria-pressed="${!!ui.moving}">${icon('move')}${h('moveLeave')}</button>
    ${button('focusCalendar',document.body.classList.contains('calendar-focus')?'exitFocus':'focusCalendar','grid','secondary')}
    <small>${h(ui.moving?'moveHelp':'moveHint')}</small></div>`);
  zoom(preference);
  if (regional) {
    const links = regional.sources.map((url,i)=>`<a href="${e(url)}" target="_blank" rel="noopener">${h('officialSource',{number:i+1})}</a>`).join('');
    const message = regional.pending ? h('schoolPendingNotice',{year:state.year}) : h('schoolVerified');
    $('#planning .legend').insertAdjacentHTML('beforebegin',`<div class="school-coverage ${regional.pending?'partial':''}"><span>${icon(regional.pending?'calendar':'check')}${message}</span><div>${links}</div></div>`);
  }
}
function weekStep(step){
  const current=ui.focus?.startsWith(state.year+'-')?ui.focus:today().startsWith(state.year+'-')?today():state.year+'-01-01';
  const date=add(current,step*7),year=Number(date.slice(0,4));
  if(year<1900||year>2199)return;
  if(year!==state.year)changeSettings({year});
  ui.view='week';ui.focus=date;ui.month=Number(date.slice(5,7))-1;drawCalendar();
}
bus.addEventListener('change',()=>{
  vault.current().plan=state;
  vault.persist().then(()=>{saveFailed=false;}).catch(()=>{saveFailed=true;notice(t('saveFailed'));});
  render();
});
function commit(next) {
  validate(next);
  if(preference('autoBackup')==='on'){
    try{
      const latest=snapshots()[0];
      if(!latest||Date.now()-latest.date>=(Number(preference('hours38'))||24)*3600000)archive(state);
    }catch{notice(t('backupFailed'));}
  }
  vault.record(vault.current(),next);
  past.push(state);
  if (past.length>40) past.shift();
  future.length=0;
  state=next;
  bus.dispatchEvent(new Event('change'));
}
function history(from,to) {
  if (!from.length) return;
  sync?.abort();
  ui.loading=false;
  to.push(state);
  state=from.pop();
  vault.record(vault.current(),state);
  queueMicrotask(()=>refreshReligious());
  ui.focus=null;
  bus.dispatchEvent(new Event('change'));
}
async function calendarData(state,signal,force=false){
  const {year,zone,territory,region} = state;
  const holidayRegion = zone==='DROM' ? territory ?? 'guadeloupe' : region ?? 'metropole';
  const fallback = baseline(state);
  const requests = [
    ['holidays','holidays:'+year+':'+holidayRegion,()=>fetchHolidays(year,holidayRegion,signal)],
    ['schoolHolidays','school-civil-v2:'+year+':'+zone+':'+(territory ?? ''),()=>fetchSchool(year,zone,territory ?? 'guadeloupe',signal)]
  ];
  return Promise.all(requests.map(async ([section,key,fetcher])=>{
      if (section==='schoolHolidays' && regionalSchool({year,zone,territory})) return [section,fallback[section],'local',0];
      const cache = readCache(key);
      if (!force && cache?.rows && Date.now()-cache.timestamp < 86400000) return [section,cache.rows,'cache',cache.timestamp];
      try {
        const rows = await fetcher();
        const timestamp = Date.now();
        writeCache(key,rows,timestamp);
        return [section,rows,'online',timestamp];
      } catch {
        return cache?.rows ? [section,cache.rows,'cache',cache.timestamp] : [section,fallback[section],fallback.sources[section],0];
      }
  }));
}

async function comparisonYear(current,year,signal){
  if(current.year===year)return {...current,sources:current.sources??{holidays:current.mode??'file',schoolHolidays:current.mode??'file'}};
  const plan=withZones({...current,year});
  Object.assign(plan,baseline(plan));
  plan.schoolPending=regionalSchool(plan)?.pending;
  if(plan.mode==='internet'){
    const controller=new AbortController();
    signal.addEventListener('abort',()=>controller.abort(),{once:true});
    const timer=setTimeout(()=>controller.abort(),6500);
    try{
      for(const [section,rows,origin] of await calendarData(plan,controller.signal)){
        plan[section]=rows;
        plan.sources[section]=origin;
      }
    }finally{clearTimeout(timer);}
  }else{
    for(const section of ['holidays','schoolHolidays']){
      const saved=plan.calendars?.[section]?.[calendarKey(plan,section)];
      if(saved){
        plan[section]=saved;
        plan.sources[section]=plan.mode??'file';
        if(section==='schoolHolidays'&&plan.mode==='file')plan.schoolPending=null;
      }
    }
  }
  return plan;
}

async function refresh(force=false,track=false) {
  sync?.abort();
  if (state.mode!=='internet') {ui.loading=false;return;}
  const controller = new AbortController();
  sync=controller;
  ui.loading=true;
  if(force||track)render();
  else if($('[data-action=refresh]'))$('[data-action=refresh]').disabled=true;
  const timeout = setTimeout(()=>controller.abort('timeout'),6500);
  try {
    const results = await calendarData(state,controller.signal,force);
    if (sync!==controller || (controller.signal.aborted && controller.signal.reason!=='timeout') || state.mode!=='internet') return;
    const next = {...state,sources:{},synced:0};
    for (const [section,rows,origin,time] of results) {
      next[section]=rows;
      next.sources[section]=origin;
      next.synced=Math.max(next.synced,time);
    }
    validate(next);
    ui.loading=false;
    if (track) commit(next);
    else {state=next;bus.dispatchEvent(new Event('change'));}
    if (results.some(([section,,origin])=>!['online','cache'].includes(origin) && !(section==='schoolHolidays' && regionalSchool(state)))) notice(t(next.sources.schoolHolidays==='missing'?'schoolUnavailable':'offline'));
    else if (force) notice(t('refreshed'));
  } catch {
    if (sync===controller) {ui.loading=false;render();notice(t('syncFailed'));}
  } finally {clearTimeout(timeout);}
}
function open(title,body,context=null) {
  active=context;
  dialog.innerHTML = '<div class="dialog-head"><h2 id="dialog-title">'+e(title)+'</h2>'+button('close','close','close','icon-button',true)+'</div>'+body;
  if (!dialog.open) dialog.showModal();
  (dialog.querySelector('input:not([type=hidden]), select') ?? dialog.querySelector('button')).focus();
}
function edit(section, item={}, rowId=null) {
  const date = ui.focus?.startsWith(state.year+'-') ? ui.focus : today().startsWith(state.year+'-') ? today() : bounds(state.year).start;
  const value = {start:date,end:date,date,...item};
  open(t(rowId===null?'createTitle':'editTitle',{kind:t(section)}),eventForm(section,value,state,rowId!==null),{section,rowId});
  if(rowId!=null)$('#item-form').dataset.rowId=rowId;
  if(item.origin36)$('#item-form').insertAdjacentHTML('afterbegin','<small>'+e(item.origin36)+'</small>');
  if(section==='vacations')$('#item-form .form-actions').insertAdjacentHTML('beforebegin','<label>'+({fr:'Statut personnalisé',en:'Custom status',es:'Estado personalizado'}[language])+'<input name="label36" maxlength="80" value="'+e(item.label36)+'"></label>');
  if (section==='vacations') preview($('#item-form'),{...withZones(state),schoolPending:state.mode==='file'?null:regionalSchool(state)?.pending});
}
function details(date) {
  const entries = index.get(date);
  if (!entries) return;
  ui.focus=date;
  open(format(date,state,true),`<div class="day-detail">${Object.entries(entries).flatMap(([section,items])=>items.map(item=>`<div class="detail-row"><i class="dot ${section}"></i><div><strong>${e(item.title ?? item.name)}</strong><small>${h(section)}</small></div>${item.id?'<button class="secondary" data-edit="'+section+'" data-id="'+e(item.id)+'">'+h('edit')+'</button>':''}</div>`)).join('') || '<p>'+h('emptyDay')+'</p>'}</div><div class="form-actions">${button('create-event','newEvent','plus','secondary')}${button('create-leave','newPlan','plus','primary')}</div>`);
}
function manage() {
  open(t('manageDates'),['holidays','schoolHolidays','exclusions'].map(section=>`<section class="manage-group"><h3>${h(section)}</h3><button class="secondary" type="button" data-new="${section}">${icon('plus')}${h('add')}</button>
  <ul>${state[section].filter(item=>section!=='exclusions'||overlaps(item,bounds(state.year))).map(item=>`<li><span>${e(item.name ?? item.title)}<small>${e(item.date?format(item.date,state):range(item,state))}</small></span><button class="secondary" data-edit="${section}" data-id="${e(item.id ?? state[section].indexOf(item))}">${h('edit')}</button></li>`).join('')}</ul></section>`).join(''));
}
const calendarKey = (planner,section) => planner.customArea
  ? [planner.year,'custom',planner.customArea].join(':')
  : section==='holidays'
  ? [planner.year,planner.zone==='DROM' ? planner.territory ?? 'guadeloupe' : planner.region ?? 'metropole'].join(':')
  : [planner.year,planner.zone,planner.zone==='DROM' ? planner.territory ?? 'guadeloupe' : ''].join(':');

function changeSettings(values) {
  sync?.abort();
  ui.loading=false;
  let next={...state,...values};
  const contextChanged = ['year','zone','region','territory','customArea'].some(key=>(next[key] ?? '')!==(state[key] ?? ''));
  const calendars = structuredClone(state.calendars ?? {holidays:{},schoolHolidays:{}});
  for (const section of ['holidays','schoolHolidays']) {
    const currentKey = calendarKey(state,section);
    const nextKey = calendarKey(next,section);
    if (state.mode !== 'internet') calendars[section][currentKey] = state[section];
    if (next.mode !== 'internet' && calendars[section][nextKey]) next[section] = calendars[section][nextKey];
    else if (currentKey !== nextKey) next[section] = baseline(next)[section];
  }
  next.calendars = calendars;
  if (contextChanged && next.mode==='internet') Object.assign(next,baseline(next));
  if (next.mode!=='internet') {
    next.sources={holidays:next.mode,schoolHolidays:next.mode};
    next.synced=0;
  }
  ui.focus=null;
  const modeChanged = state.mode!==next.mode;
  commit(next);
  if (contextChanged) refreshReligious();
  if (next.mode==='internet' && (contextChanged || modeChanged || !next.synced)) refresh();
}
function shiftYear(step) {
  const year=state.year+step;
  if(year<1900||year>2199)return;
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&preference('power')!=='1')
    document.startViewTransition(()=>changeSettings({year}));
  else changeSettings({year});
}
function importDialog() {
  open(t('import'),`<form id="import-form"><p>${h('importHelp')}</p><label><span>${h('file')}</span><input type="file" name="file" accept=".json,application/json" required></label><p class="form-error" role="alert"></p><div class="form-actions"><button class="primary" type="submit">${h('import')}</button></div></form>`);
}
async function exportFile(name,content,type) {
  try {
    if (native) await shareFile(name,content);
    else download(name,content,type);
  } catch {
    notice(t('exportFailed'));
  }
}
function backups(){
  try{
    const rows=snapshots();
    open(t('copies'),`<p>${h('backupHelp')}</p>
      <label class="inline"><input id="autoBackup" type="checkbox" ${preference('autoBackup')==='on'?'checked':''}>${h('automatic')}</label>
      <div class="export-options">${button('snapshot','snapshot','plus','secondary')}${button('share-plan','sharePlan','arrow','secondary')}</div>
      ${rows.map(({date,plan},i)=>`<div class="backup-row"><span>${e(new Date(date).toLocaleString(language))} · ${plan.year}</span>
        <button class="secondary" data-restore="${i}">${h('restore')}</button></div>`).join('')}
      ${rows.length?button('clear-copies','clearCopies',null,'danger'):''}`);
    $('#autoBackup').onchange=event=>preference('autoBackup',event.target.checked?'on':'off');
    dialog.querySelectorAll('[data-restore]').forEach(btn=>btn.onclick=()=>{
      if(!confirm(t('restorePrompt')))return;
      sync?.abort();ui.loading=false;ui.focus=null;
      commit(rows[Number(btn.dataset.restore)].plan);
      dialog.close();
    });
  }catch{notice(t('backupFailed'));}
}
async function sharePlan(){
  if(!confirm(t('shareWarning')))return;
  const name='Escale-'+state.year+'.json', data=JSON.stringify(state);
  try{
    const files=[new File([data],name,{type:'application/json'})];
    if(navigator.canShare?.({files})){await navigator.share({files});return;}
  }catch(error){if(error.name==='AbortError')return;}
  await exportFile(name,data,'application/json');
}
function exportDialog() {
  open(t('export'),`<div class="export-options">${button('backups','copies','users','secondary')}${button('json','exportJSON','download','secondary')}${button('ics','exportICS','calendar','secondary')}${button('xlsx','excel','download','secondary')}${button('csv','exportCSV','list','secondary')}${native?'':button('print','print','download','secondary')}${button('import','import','download','secondary')}</div>`);
}
function advanceMonth(step) {
  ui.month+=step;
  ui.focus=null;
  if (ui.month<0||ui.month>11) {
    if (state.year+(step>0?1:-1)<1900||state.year+(step>0?1:-1)>2199) {ui.month-=step;return;}
    ui.month=(ui.month+12)%12;
    shiftYear(step>0?1:-1);
  } else drawCalendar();
}
function updateNav(){
  const current=location.hash||'#planning';
  document.querySelectorAll('nav a').forEach(link=>{
    const selected=link.hash===current;
    link.classList.toggle('nav-current',selected);
    if(selected)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange',updateNav);

function revealGuide() {
  const target = document.getElementById(location.hash.slice(1));
  if(target?.id==='downloads'&&!target.hidden){
    // Deep links can arrive before the first render reveals the download cards.
    requestAnimationFrame(()=>{if(location.hash==='#downloads')target.scrollIntoView({behavior:'instant'})});
    return;
  }
  const section = target?.closest('.public-guides details');
  if (!section) return;
  section.open = true;
  target.scrollIntoView();
}
window.addEventListener('hashchange',revealGuide);
function context29(){
  const home=vault.current();
  return {state,open,edit,pref:preference,paint:render,print:actions.print,
    save:(patch,close=true)=>{
      if(home!==vault.current()||!dialog.open)return;
      stop();commit({...state,...patch});
      if(close)dialog.close();
      notice(t('saved'));
    },
    forYear:year=>{
      const plan=withZones({...state,year});
      if(year!==state.year){
        Object.assign(plan,baseline(plan));
        if(plan.mode!=='internet')for(const section of ['holidays','schoolHolidays']){
          const stored=plan.calendars?.[section]?.[calendarKey(plan,section)];
          if(stored)plan[section]=stored;
        }
      }
      plan.schoolPending=regionalSchool(plan)?.pending;
      delete plan.kit;delete plan.banner;delete plan.calendars;delete plan.expedition37;delete plan.chat39;
      return plan;
    }};
}
async function launch33(panel){
  const home=vault.current();
  const module=await import('./components/hub33.js');
  if(home===vault.current())module.hub({...context29(),live:()=>home===vault.current()?state:null},panel);
}
async function launch36(mode,fragment){
  const home=vault.current();
  const {panels}=await import('./components/panels36.js');
  if(home===vault.current())panels({...context29(),exportFile,go:id=>{const target=document.querySelector('#tools [data-action="'+CSS.escape(id)+'"]');if(target)target.click();else actions[id]?.()}},mode,fragment);
}
const actions = {
  space36:()=>launch36(0),smart36:()=>launch36(1),family36:()=>launch36(2),commands36:()=>launch36(3),
  intelligence31:()=>launch33('intelligence'),
  explorer32:()=>launch33('explorer'),
  wallet33:()=>launch33('wallet'),
  travel37:async()=>{const {travel37}=await import('./components/travel37.js');travel37({...context29(),live:()=>state})},
  security38:async()=>{const {security38}=await import('./components/security38.js');security38({...context29(),live:()=>state,archive,exportFile,privacy:actions.privacy,copies:actions.backups})},
  assistant30:async()=> (await import('./components/compass.js')).assistant({...context29(),exportFile,care:actions.careDesk,lab:actions.lab}),
  wrapped30:async()=> (await import('./components/compass.js')).wrapped({...context29(),exportFile}),
  lab:async()=> (await import('./components/lab.js')).lab(context29()),
  periodTool:async()=> (await import('./components/lab.js')).periods(context29()),
  kit29:async()=> (await import('./components/kit.js')).kitPanel(context29()),
  docs:async()=> (await import('./components/kit.js')).kitPanel(context29(),'docs'),
  design:()=>design(context29()),
  privacy:()=>privacy({open,commit,notice,initial,exportFile,stop}),
  careDesk:async()=>{
    const {care,configure}=await import('./components/care.js');
    care(withZones(state),open,edit,()=>configure(state,open,commit,actions.careDesk));
  },
  performance:async()=>{open(t('performance'),`<p>${h('bootTime')} · ${loadTime} ms</p><p>${h('renderTime')} · ${Math.round(renderTime)} ms</p><p>Web Worker · ${typeof Worker!=='undefined'?'✓':'—'}</p><p>IndexedDB · ${new Blob([JSON.stringify(vault.workspace)]).size} B</p><p id="quota33"></p>`);
    const status=$('#quota33');
    try{
      const info=await navigator.storage?.estimate?.();
      if(info?.quota&&status?.isConnected){
        const pct=Math.round(100*info.usage/info.quota);
        status.textContent=t('storage33')+' · '+Math.round(info.usage/1048576)+' / '+Math.round(info.quota/1048576)+' MiB ('+pct+'%)'+(pct>=85?' ⚠ '+t('backup33'):'');
      }
    }catch{}
  },
  prevWeek:()=>weekStep(-1),'nextWeek':()=>weekStep(1),

  side:()=>{preference('side',preference('side')==='1'?'0':'1');tools(state,preference);shortcuts(state,preference);decorate(state,preference);updateNav();},
  guide:()=>open(t('guide'),help()),
  annual:()=>{dialog.close();$('#overview>details').open=true;render();$('#annual-form').scrollIntoView();},
  wizard:()=>wizard(state,open,values=>{
    preference('guided','1');changeSettings(values);dialog.close();actions.settings();
  }),
  issues:()=>open(t('collision'),problems.map(v=>`<button class="due-link" data-edit="vacations" data-id="${e(v.id)}">${e(v.title)} · ${v.start} → ${h('edit')}</button>`).join('')),
  focusCalendar:()=>{
    const full=document.body.classList.toggle('calendar-focus');
    if(full)ui.scroll=window.scrollY;
    render();
    if(!full)window.scrollTo(0,ui.scroll??0);
  },
  finance:()=>{open(t('finance'),financePanel(state));bindFinance($('.finances'));},
  xlsx:()=>exportExpenses(state,exportFile),
  copyBalance:async btn=>{
    const row=btn.closest('[data-member]'),member=state.family.find(m=>m.id===row.dataset.member);
    if(!member){notice(t('emptyParents'));return;}
    btn.disabled=true;
    try{
      const previous=await comparisonYear(state,state.year-1,new AbortController().signal);
      if(!btn.isConnected)return;
      const credit=account(previous,member).cp;
      row.querySelector('[name=carry]').value=Math.max(0,credit);
    }catch{notice(t('syncFailed'));}
    finally{btn.disabled=false;}
  },
  payer:()=>{$('#payers').insertAdjacentHTML('beforeend',party());$('#payers .payer:last-child input').focus();},
  participants:()=>{
    const names=[...document.querySelectorAll('#payers [name=payer]')].map(el=>el.value);
    const members=new FormData($('#item-form')).getAll('members');
    for(const p of state.family.filter(p=>members.includes(p.id)&&!names.includes(p.name)))
      $('#payers').insertAdjacentHTML('beforeend',party({name:p.name}));
    $('#item-form [name=title]').dispatchEvent(new Event('input',{bubbles:true}));
  },
  backups,
  snapshot:async()=>{try{archive(state);await vault.persist();backups();}catch{notice(t('backupFailed'));}},
  'clear-copies':async()=>{if(confirm(t('clearCopies')+' ?')){
    vault.current().copies=[];await vault.persist();backups();
  }},
  'share-plan':sharePlan,
  atlas:btn=>atlas(state.vacations.find(v=>v.id===btn.dataset.id).travel.destination,open,t('atlas'),weather=>{
    if(dialog.open)commit({...state,smart36:{...state.smart36,weather}});
  }),
  journal:btn=>{
    const paper=document.createElement('article');
    paper.id='journal';
    paper.innerHTML=journal(state.vacations.find(v=>v.id===btn.dataset.id),state);
    if(native){
      const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font:16px/1.5 system-ui;margin:2em;overflow-wrap:anywhere}header{color:#174c95}p{white-space:pre-wrap}</style>'+paper.outerHTML;
      return exportFile('Escale-'+state.year+'.html',html,'text/html');
    }
    document.body.append(paper);
    try{window.print();}finally{paper.remove();}
  },
  search:()=>searchDialog(searchable,open,edit,details),
  move:()=>{ui.moving=!ui.moving;drag=null;render();},
  close:()=>dialog.close(),
  settings:()=>{
    open(t('settings'),settings(state));
    const area=$('[name=customArea]');
    area.oninput=()=>{
      for(const field of ['zone','territory','region','mode']){
        $('#settings-form [name='+field+']').closest('label').hidden=!!area.value.trim();
      }
    };
    area.oninput();
  },
  'previous-year':()=>shiftYear(-1),'next-year':()=>shiftYear(1),
  'previous-month':()=>advanceMonth(-1),'next-month':()=>advanceMonth(1),
  'new-trip':()=>edit('vacations',{type:'trip'}),
  'create-leave':()=>edit('vacations'),'create-event':()=>edit('events'),'create-exclusion':()=>edit('exclusions'),
  manage,refresh:()=>{refresh(true,true);refreshReligious(true);},
  'refresh-religious':()=>{
    for (const tradition of traditions.filter(key=>key!=='jewish')) ui.religious.delete(state.year+':'+tradition);
    render();
    if (ui.layers.has('jewish')) refreshReligious(true);
    else notice(t('refreshed'));
  },
  'language-es':()=>changeLanguage('es'),'language-fr':()=>changeLanguage('fr'),'language-en':()=>changeLanguage('en'),undo:()=>history(past,future),redo:()=>history(future,past),
  ideas:()=>{ui.expanded=!ui.expanded;render();},
  'add-member':()=>{
    $('#family-fields').insertAdjacentHTML('beforeend',memberForm({id:uid(),name:'',role:'child',color:'#805ad5'},state.year));
    $('#family-fields fieldset:last-child input').focus();
  },
  'remove-member':target=>{
    const row=target.closest('[data-member]');
    if (state.vacations.some(item=>item.members.includes(row.dataset.member))) {
      $('#settings-form .form-error').textContent=t('memberUsed');return;
    }
    row.remove();
    $('[data-action="add-member"]').focus();
  },
  'delete-item':()=>{
    const {section,rowId}=active;
    open(t('delete'),'<p>'+h('confirmDelete')+'</p><div class="form-actions">'+button('close','cancel',null,'secondary')+button('confirm-delete','delete',null,'danger')+'</div>',{section,rowId});
  },
  'confirm-delete':()=>{
    const {section,rowId}=active;
    const next={...state,[section]:state[section].filter((item,i)=>(item.id??String(i))!==rowId)};
    commit(next);
    if (['holidays','schoolHolidays'].includes(section)) manage(); else dialog.close();
    notice(t('deleted'));
    const undo=document.createElement('button');
    undo.textContent=t('undo');undo.className='secondary';
    undo.onclick=()=>{if(state===next)actions.undo();$('#toast').replaceChildren()};
    $('#toast').append(' ',undo);
  },
  'alert-settings':()=>open(t('alertSettings'),reminders.settings()),
  'single-ics':()=>{
    const {entry,section}=active;
    const plan={year:state.year,holidays:[],schoolHolidays:[],events:[],vacations:[],exclusions:[],
      [section]:[{...entry,notes:undefined,reminder:section==='vacations'?Number(preference('lead')??3):entry.reminder}]};
    exportFile('escale-'+entry.start+'.ics',toICS(plan),'text/calendar;charset=utf-8');
  },
  import:importDialog,export:exportDialog,
  json:()=>exportFile('escale-'+state.year+'.json',JSON.stringify(state,null,2),'application/json'),
  ics:()=>exportFile('escale-'+state.year+'.ics',toICS(state),'text/calendar;charset=utf-8'),
  csv:()=>exportFile('escale-'+state.year+'.csv',toCSV(state,[t('date'),t('member'),t('type')],{cp:t('cp'),rtt:t('rtt')}),'text/csv;charset=utf-8'),
  print:()=>{
    dialog.close();
    const view=ui.view;
    ui.view='year';
    render();
    window.print();
    ui.view=view;
    render();
  }
};
document.addEventListener('click',event=>{
  const target=event.target.closest('button');
  if (!target||!state) return;
  const {action,edit:section,id,idea,month,view,layer,date,new:fresh}=target.dataset;
  if(target.dataset.dayLink){details(target.dataset.dayLink);return;}
  if(target.dataset.shift){
    const form=$('#item-form'),delta=(Date.parse(target.dataset.shift)-Date.parse(form.elements.start.value))/86400000;
    for(const el of form.querySelectorAll('[name=start],[name=end],[name=when]'))if(el.value)el.value=add(el.value,delta);
    form.elements.start.dispatchEvent(new Event('input',{bubbles:true}));
    return;
  }
  if(target.hasAttribute('data-remove-party')){
    target.closest('.payer').remove();
    $('#item-form [name=title]').dispatchEvent(new Event('input',{bubbles:true}));
    return;
  }
  if(target.dataset.calendar){
    const section=target.dataset.calendar;
    const entry=state[section].find(item=>item.id===id);
    if(entry&&entry.status!=='rejected')open(t('addCalendar'),calendarDialog({...entry,start:target.dataset.start,end:target.dataset.end},state),{entry,section});
    return;
  }
  if(target.hasAttribute('data-add-row')){
    const group=target.dataset.addRow;
    target.insertAdjacentHTML('beforebegin',travelRow(group,{when:$('#item-form').elements.start.value}));
    target.previousElementSibling.querySelector('input').focus();
    return;
  }
  if(target.hasAttribute('data-remove-row')){target.closest('.travel-row').remove();return;}
  if (target.dataset.spend) $('#month-total').textContent=target.dataset.spend;
  else if (target.dataset.apply!==undefined && planState===state) {
    const plan=plans?.[Number(target.dataset.apply)];
    if (!plan || plan.error) return;
    const items=plan.rows.map(({care,...row})=>({...row,id:uid(),title:t(care?'childcare':plan.strategy)}));
    plans=null;
    delete $('#overview').dataset.dirty;
    commit({...state,vacations:[...state.vacations,...items]});
    notice(t('saved'));
  }
  else if (action) actions[action]?.(target);
  else if (section) {
    const item=state[section].find((item,i)=>(item.id??String(i))===id);
    if (item) edit(section,item,id);
  } else if (fresh) edit(fresh);
  else if (idea!==undefined) {
    const item=options[Number(idea)];
    edit('vacations',{start:item.start,end:item.end,type:item.type,title:item.holiday?.name??t('schoolBreak'),members:state.family.filter(member=>member.role==='parent'||(item.school&&member.schooled!==false)).map(member=>member.id)});
  } else if (month!==undefined) {ui.month=Number(month);ui.view='month';drawCalendar();$('#planning .month h3 button')?.focus();}
  else if (view) {ui.view=view;drawCalendar();}
  else if (layer) {
    ui.layers.has(layer)?ui.layers.delete(layer):ui.layers.add(layer);
    preference('layers',layers.filter(key=>ui.layers.has(key)).join(','));
    if (traditions.includes(layer)) preference('religious',traditions.filter(key=>ui.layers.has(key)).join(','));
    render();
    if (layer==='jewish'&&ui.layers.has(layer)) refreshReligious();
  }
  else if (date && !dialog.open) details(date);
});
document.addEventListener('change',event=>{
  const field=event.target;
  if(field.dataset.pack!==undefined){
    const next=structuredClone(state);
    next.vacations.find(v=>v.id===field.dataset.trip).travel.packing[Number(field.dataset.pack)].done=field.checked;
    commit(next);
  }
  if(field.form?.id==='item-form'&&field.name==='type'&&field.value==='trip')$('.travel-editor').open=true;
});
document.addEventListener('input',event=>{
  if(event.target.form?.id==='annual-form'){
    planRequest++;
    $('#overview').dataset.dirty='1';
    plans=null;
    $('#comparisons').replaceChildren();
  }
  if (event.target.form?.id==='item-form' && active?.section==='vacations') preview(event.target.form,{...withZones(state),schoolPending:state.mode==='file'?null:regionalSchool(state)?.pending});
  if(event.target.form?.id==='settings-form'&&event.target.type==='color'){
    if(event.target.name==='accent')$('[name=useAccent]').checked=true;
    if(event.target.name.startsWith('color-'))$('[name=useColors]').checked=true;
  }
  if (event.target.form?.id==='settings-form' && event.target.name==='zone') $('#territory-field').hidden=event.target.value!=='DROM';
});
document.addEventListener('submit',async event=>{
  const form=event.target;
  if(form.id==='annual-form'){
    event.preventDefault();
    const data=new FormData(form);
    const config={cap:data.get('cap')===''?null:Number(data.get('cap')),daily:Number(data.get('daily')),
      reserve:Number(data.get('reserve')),priority:data.has('priority'),summer:data.has('summer'),care:data.has('care')};
    config.variants=[0,1,2].map(i=>Object.fromEntries(['cap','daily','maxDays'].filter(k=>data.get(k+i)!=='').map(k=>[k,Number(data.get(k+i))])));
    const saveTargets=event.submitter?.value==='save';
    if(saveTargets)delete $('#overview').dataset.dirty;
    if(saveTargets&&JSON.stringify(state.annual?.[state.year])!==JSON.stringify(config))
      commit({...state,annual:{...state.annual,[state.year]:config}});
    planState=state;
    const base={...withZones(state),schoolPending:state.mode==='file'?null:regionalSchool(state)?.pending};
    const request=++planRequest,source=state;
    $('#comparisons').textContent=t('loading');
    const result=await calculate(base,config);
    if(request!==planRequest||source!==state)return;
    plans=result;
    $('#comparisons').innerHTML=comparisons(plans,state);
    $('#comparisons').scrollIntoView({block:'nearest'});
    return;
  }
  if (!['item-form','settings-form','import-form'].includes(form.id)) return;
  event.preventDefault();
  const error=form.querySelector('.form-error');
  error.textContent='';
  try {
    if (form.id==='settings-form') {
      changeSettings(readSettings(form,state));
      dialog.close();
    } else if (form.id==='import-form') {
      const file=new FormData(form).get('file');
      if (file.size>100*1024*1024) throw Error('fileSize');
      const submit=form.querySelector('[type=submit]');
      submit.disabled=true;
      submit.textContent=t('loading');
      const parsed=JSON.parse(await file.text());
      if (!dialog.open||!form.isConnected) return;
      const next={...validate(parsed),mode:'file',sources:{holidays:'file',schoolHolidays:'file'},synced:0};
      sync?.abort();ui.loading=false;ui.focus=null;
      commit(next);
      refreshReligious();
      dialog.close();
    } else {
      const {section,rowId}=active;
      const official=['holidays','schoolHolidays'].includes(section);
      const record=readEvent(form,section,official?undefined:rowId);
      const prior=state[section].find(x=>x.id===rowId);
      if(prior?.origin36)record.origin36=prior.origin36;
      if(section==='vacations')record.label36=form.elements.label36.value;
      if (record.end && record.start>record.end) throw Error('dateOrder');
      if (section==='holidays' && !record.date.startsWith(state.year+'-') ||
          section==='schoolHolidays' && !overlaps(record,bounds(state.year))) throw Error('dateYear');
      if (record.end && Date.parse(record.end)-Date.parse(record.start)>366*86400000) throw Error('dateLength');
      if (section==='vacations'&&!record.members.length) throw Error('chooseMembers');
      if(record.travel && [...record.travel.stops,...record.travel.bookings].some(r=>r.when<record.start||r.when>record.end)) throw Error('travelDates');
      const rows=state[section].filter((item,i)=>(item.id??String(i))!==rowId);
      if (section==='holidays'&&rows.some(item=>item.date===record.date) ||
          ['schoolHolidays','exclusions'].includes(section)&&rows.some(item=>overlaps(item,record))) throw Error('overlap');
      const next={...state,[section]:[...rows,record]};
      if(section==='vacations'&&prior&&prior.start!==record.start&&state.expedition37){
        const delta=(Date.parse(record.start)-Date.parse(prior.start))/86400000;
        if(add(prior.end,delta)===record.end)next.expedition37=state.expedition37.map(x=>x.id===rowId?
          {...x,stages:x.stages.map(p=>({...p,date:add(p.date,delta)}))}:x);
      }
      commit(next);
      if (official) manage(); else dialog.close();
    }
    notice(t('saved'));
  } catch (issue) {
    const submit=form.querySelector('[type=submit]');
    submit.disabled=false;
    submit.textContent=t(form.id==='import-form'?'import':'save');
    error.textContent=issue instanceof SyntaxError ? t('invalidJSON') :
      ['travelDates','dateOrder','dateYear','dateLength','chooseMembers','overlap','fileSize'].includes(issue.message) ? t(issue.message) : t('invalidSection',{section:t([ ...collections,'family','version','year','zone','settings'].includes(issue.message)?issue.message:'file')});
  }
});
function highlight(start,end) {
  const lower=start<end?start:end,upper=start<end?end:start;
  document.querySelectorAll('[data-date]').forEach(cell=>cell.classList.toggle('selecting',!!start&&cell.dataset.date>=lower&&cell.dataset.date<=upper));
}
function reviewMove(item,source,target){
  const next=reschedule(item,source,target);
  ui.moving=false;
  ui.focus=target;
  render();
  edit('vacations',next,item.id);
  $('#item-form').insertAdjacentHTML('afterbegin',`<p class="move-review">${h('reviewMove',{before:range(item,state),after:range(next,state)})}</p>`);
}
$('#planning').addEventListener('pointerdown',event=>{
  const cell=event.target.closest('[data-date]');
  if(!cell||event.button!==0||!event.isPrimary)return;
  const start=cell.dataset.date;
  const moving=cell.classList.contains('movable')&&!event.shiftKey;
  if(event.pointerType==='touch'&&(!ui.moving||!moving))return;
  if(ui.moving&&!moving)return;
  drag={start,end:start,id:event.pointerId,moving};
});
window.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  const cell=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-date]');
  if(!cell||cell.dataset.date===drag.end)return;
  drag.end=cell.dataset.date;
  if(!drag.moving)return highlight(drag.start,drag.end);
  const items=index.get(drag.start).vacations;
  if(items.length===1){
    const shifted=reschedule(items[0],drag.start,drag.end);
    highlight(shifted.start,shifted.end);
  }else highlight(drag.end,drag.end);
});
function cancelDrag(){drag=null;highlight('','');}
window.addEventListener('pointercancel',cancelDrag);
window.addEventListener('blur',cancelDrag);
window.addEventListener('pointerup',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  const {start,moving}=drag;
  const end=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-date]')?.dataset.date;
  cancelDrag();
  if(!end||start===end)return;
  if(!moving)return edit('vacations',{start:start<end?start:end,end:start<end?end:start});
  const items=index.get(start)?.vacations;
  if(!items?.length)return;
  if(items.length===1)return reviewMove(items[0],start,end);
  open(t('moveLeave'),items.map((item,i)=>`<button class="secondary" data-pick="${i}">${e(item.title)} · ${e(range(item,state))}</button>`).join(''));
  dialog.querySelectorAll('[data-pick]').forEach(btn=>btn.onclick=()=>reviewMove(items[Number(btn.dataset.pick)],start,end));
});
$('#planning').addEventListener('focusin',event=>{
  const cell=event.target.closest('[data-date]');
  if (!cell?.closest('[role=grid]')) return;
  cell.closest('[role=grid]').querySelectorAll('[data-date]').forEach(node=>node.tabIndex=node===cell?0:-1);
});
document.addEventListener('keydown',event=>{
  if(!dialog.open&&state&&((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'||event.key==='/'&&!event.target.closest('input,textarea,select'))){
    event.preventDefault();if(event.key==='/')actions.search();else actions.commands36();return;
  }
  if(event.key==='Escape'&&!dialog.open){if(document.body.classList.contains('calendar-focus'))actions.focusCalendar();drag=null;highlight('','');if(ui.moving)actions.move();}
  if ((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'&&!event.target.closest('input,textarea,select')&&!dialog.open) {
    event.preventDefault();
    event.shiftKey?actions.redo():actions.undo();
    return;
  }
  const date=event.target.dataset.date;
  if (!date||ui.view==='week') return;
  const offset=(weekday(date)-(state.weekStart??1)+7)%7;
  const jump={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-offset,End:6-offset}[event.key];
  if (jump===undefined) {
    if (event.shiftKey&&event.key==='Enter'&&ui.anchor) {
      event.preventDefault();
      const [start,end]=[date,ui.anchor].sort();
      ui.anchor=null;highlight('','');edit('vacations',{start,end});
    }
    return;
  }
  event.preventDefault();
  const next=add(date,jump);
  if (!valid(next)||!next.startsWith(state.year+'-')) return;
  if (event.shiftKey) ui.anchor??=date;
  else ui.anchor=null;
  ui.focus=next;
  if (ui.view==='month'&&Number(next.slice(5,7))-1!==ui.month) {ui.month=Number(next.slice(5,7))-1;render();}
  $('[data-date="'+next+'"]')?.focus();
  highlight(ui.anchor??'',next);
});
dialog.addEventListener('close',()=>{active=null;});

async function watchUpdates() {
  const workers=navigator.serviceWorker;
  const version=Number(new URL(import.meta.url).searchParams.get('v'));
  let pending=false;
  function reloadWhenReady(){
    const editingYear=Array.from(document.querySelectorAll('#compare input')).some(input=>input.value!==input.defaultValue);
    if($('#unlock') || dialog.open || drag || ui.anchor || saveFailed || !$('#overview') || $('#overview').dataset.dirty || editingYear){
      setTimeout(reloadWhenReady,1500);
      return;
    }
    vault.flush().then(()=>location.reload()).catch(()=>notice(t('saveFailed')));
  }
  function askVersion(){workers.controller?.postMessage('escale-version');}
  workers.addEventListener('message',event=>{
    if(!pending && event.source===workers.controller && event.data?.type==='escale-version' && event.data.version>version){
      pending=true;
      reloadWhenReady();
    }
  });
  workers.addEventListener('controllerchange',askVersion);
  const registration=await workers.register('./service-worker.js',{updateViaCache:'none'});
  askVersion();
  function check(){
    if(document.hidden)return;
    askVersion();
    if(!offline() && navigator.onLine && !registration.installing) registration.update().catch(()=>{});
  }
  window.addEventListener('online',check);
  window.addEventListener('pageshow',event=>{if(event.persisted)check();});
  document.addEventListener('visibilitychange',check);
  setInterval(check,5*60*1000);
}

async function boot() {
  document.documentElement.classList.toggle('native-app',native);
  const datasets=Object.entries({holidays:'ferie-france',schoolHolidays:'vacations-zone-c',regionalSchool:'vacances-regionales',events:'evenements',exclusions:'exclusions'}).map(async ([section,file])=>{
    try {
      const response=await fetch('./data/'+file+'.json',{signal:AbortSignal.timeout(4000)});
      if (!response.ok) throw Error(response.status);
      return [section,await response.json()];
    } catch {return [section,null];}
  });
  try {await changeLanguage(['fr','en','es'].includes(preference('language'))?preference('language'):({'es':'es','en':'en'}[navigator.language.slice(0,2)]??'fr'));}
  catch {await changeLanguage('fr');}
  const savedLayers=preference('layers');
  if(savedLayers!=null)ui.layers=new Set(layers.filter(k=>savedLayers.split(',').includes(k)));
  const religious=preference('religious')?.split(',') ?? [];
  traditions.filter(key=>religious.includes(key)).forEach(key=>ui.layers.add(key));
  const data=await Promise.all(datasets);
  localData=Object.fromEntries(data);
  {
    initial={version:'1.0',year:2027,zone:'C',mode:'internet',theme:'system',region:'metropole',territory:'guadeloupe',weekStart:1,dateFormat:'short',
      family:[
        {id:'p1',name:t('parent1'),role:'parent',color:'#205fc6',cp:25,rtt:10},{id:'p2',name:t('parent2'),role:'parent',color:'#7457ae',cp:25,rtt:10},
        {id:'c1',name:t('child1'),role:'child',color:'#ca7049',schooled:true},{id:'c2',name:t('child2'),role:'child',color:'#347eac',schooled:true}
      ],vacations:[],events:localData.events??[],exclusions:localData.exclusions??[]};
    Object.assign(initial,baseline(initial));
  }
  await startVault(initial);
  state=vault.current().plan;
  if (!native && 'serviceWorker' in navigator) watchUpdates().catch(()=>{});
  lockTimer();
  const say=(fr,en,es)=>({fr,en,es}[document.documentElement.lang]||fr);
  window.addEventListener('storage',ev=>{
    if(ev.key==='escale-pref:offline38')restrict();
    if(ev.key==='escale-revision38')notice(say('Modifications dans un autre onglet. Rechargez avant de modifier.','Changed in another tab. Reload before editing.','Cambios en otra pestaña. Recarga antes de editar.'));
  });
  for(const name of ['click','auxclick'])document.addEventListener(name,ev=>{
    const a=ev.target.closest?.('a[href]');
    if(offline()&&a&&a.origin!==location.origin&&!['blob:','data:'].includes(a.protocol)){
      ev.preventDefault();ev.stopImmediatePropagation();notice(say('Mode hors ligne','Offline mode','Modo sin conexión'));
    }
  },true);
  if(preference('remind38')&&Date.now()-(snapshots()[0]?.date||0)>Number(preference('remind38'))*86400000)notice(t('makeCopy'));
  navigator.storage?.estimate?.().then(d=>{if(d.quota&&d.quota-d.usage<52428800)notice(say('Espace faible. Exportez une copie.','Low storage. Export a copy.','Poco espacio. Exporta una copia.'))}).catch(()=>{});
  enhancements(actions,()=>ui.view);
  render();
  const incoming=()=>{
    if(location.hash.startsWith('#family36=')&&location.hash.length<2200&&state&&!dialog.open){
      const fragment=location.hash.slice(10);
      window.history.replaceState(null,'',location.pathname+location.search);
      launch36(2,fragment);
    }
  };
  incoming();window.addEventListener('hashchange',incoming);
  loadTime=Math.round(performance.now());
  $('#startup').remove();
  document.body.classList.add('ready');
  revealGuide();
  setInterval(()=>{
    if(!document.hidden&&!dialog.open&&!drag&&$('#intro')&&$('#intro').dataset.day!==today())render();
  },60000);
  if (state.mode==='internet') refresh();
  refreshReligious();
}
boot().catch(error=>{
  console.error('Escale startup',error);
  document.querySelector('#startup')?.classList.add('failed');
});
