import {add,bounds,days,includes,today,weekday,weekend} from '../modules/dates.js';
import {traditions} from '../modules/religious.js';
import {occurrences} from '../modules/optimizer.js';
import {button,e,h,format,t} from '../ui.js?v=31';
import {works,atHome} from '../modules/rhythm.js';
import {extraViews} from './studio.js';
export const layers = ['holidays','schoolHolidays','vacations','events','weekends','exclusions','custody','partTime'];
/** Build the date index used by the calendar and day details. */
export function dayIndex(state) {
  const year = bounds(state.year);
  const eventDates = occurrences(state.events,year);
  const religious = new Map();
  for (const [tradition,{rows}] of Object.entries(state.religious ?? {})) {
    for (const {date,key,eve} of rows) {
      if (!religious.has(date)) religious.set(date,{});
      const day = religious.get(date);
      (day[tradition] ??= []).push({name:eve?t('religiousEve',{name:t(key)}):t(key)});
    }
  }
  return new Map([...days(year.start,year.end)].map(date => [date,{
    custody:state.family.filter(p=>p.role==='child'&&(p.custody||p.custodyCycle)&&atHome(p,date)).map(({name})=>({name})),
    partTime:state.family.filter(p=>p.role==='parent'&&!weekend(date)&&!works(p,date)).map(({name})=>({name})),
    holidays:state.holidays.filter(item => item.date === date),
    schoolHolidays:state.schoolHolidays.filter(item => includes(item,date)),
    vacations:state.vacations.filter(item => item.status!=='rejected' && includes(item,date)),
    events:eventDates.filter(item => includes(item,date)),
    weekends:weekend(date) ? [{name:t('weekends')}] : [],
    exclusions:state.exclusions.filter(item => includes(item,date)),
    ...religious.get(date),
    schoolPending:state.schoolPending && includes(state.schoolPending,date) && !state.schoolHolidays.some(item=>includes(item,date)) ? [{name:t('schoolPending')}] : []
  }]));
}
/** Render one calendar grid with named cells and one roving tab stop. */
function monthGrid(state, month, ui, index) {
  const start = state.year+'-'+String(month+1).padStart(2,'0')+'-01';
  const next = month === 11 ? state.year+1+'-01-01' : state.year+'-'+String(month+2).padStart(2,'0')+'-01';
  const weekStart = state.weekStart ?? 1;
  const offset = (weekday(start)-weekStart+7)%7;
  const monthName = new Intl.DateTimeFormat(document.documentElement.lang,{month:'long',timeZone:'UTC'}).format(new Date(start));
  const dayName=new Intl.DateTimeFormat(document.documentElement.lang,{weekday:'short',timeZone:'UTC'});
  const names = Array.from({length:7},(_,i) => dayName.format(new Date(add('2027-01-03',(i+weekStart)%7))));
  const rows = Array.from({length:6},(_,row) => '<div class="week" role="row">'+Array.from({length:7},(_,col) => {
    const date = add(start,row*7+col-offset);
    if (date < start || date >= next) return '<span role="gridcell" class="blank"></span>';
    const info = index.get(date);
    const shown = [...layers,...traditions,'schoolPending'].filter(layer => (ui.layers.has(layer) || layer==='schoolPending' && ui.layers.has('schoolHolidays')) && info[layer]?.length);
    const notes = Object.values(info).flat().map(item => item.name ?? item.title);
    const description = format(date,state,true)+(notes.length ? ' · '+notes.join(', ') : '');
    return `<div role="gridcell"><button type="button" class="day ${shown.includes('vacations')?'movable ':''}${shown.join(' ')}" data-date="${date}" tabindex="${date === (ui.focus?.slice(0,7) === start.slice(0,7) ? ui.focus : start) ? 0 : -1}" aria-label="${e(description)}" title="${e(description)}" ${date === ui.today ? 'aria-current="date"' : ''}><span>${Number(date.slice(-2))}</span>${shown.filter(layer => layer !== 'weekends' && layer !== 'schoolHolidays' && layer !== 'schoolPending').length ? '<i class="marks" aria-hidden="true">'+shown.filter(layer => layer !== 'weekends' && layer !== 'schoolHolidays' && layer !== 'schoolPending').map(layer=>'<i class="dot '+layer+'"></i>').join('')+'</i>' : ''}</button></div>`;
  }).join('')+'</div>').join('');
  return `<article class="month"><h3><button data-month="${month}" title="${h('openMonth')}" type="button">${e(monthName)}</button></h3><div role="grid" aria-describedby="calendar-keys" aria-label="${e(monthName+' '+state.year)}"><div class="week days-head" role="row">${names.map(name=>'<span role="columnheader" aria-label="'+e(name)+'">'+e(name.slice(0,2))+'</span>').join('')}</div>${rows}</div></article>`;
}
/** Render annual or monthly calendar with visibility controls. */
export function calendar(state,ui,index,incremental=false) {
  ui.today = today();
  // Compare only the fields displayed in the grid, never photos or documents.
  const signature=[state.year,state.weekStart,state.dateFormat,ui.today,document.documentElement.lang,...ui.layers].join('|');
  const keys=Array.from({length:12},()=>[signature]);
  for(const [date,info] of index){
    const labels=Object.entries(info).filter(([,items])=>items.length)
      .map(([layer,items])=>[layer,...items.map(x=>x.title??x.name)]);
    if(labels.length||date===ui.focus)keys[Number(date.slice(5,7))-1].push([date,date===ui.focus,labels]);
  }
  const previous=ui.monthKeys;
  ui.monthKeys=keys.map(x=>JSON.stringify(x));
  const sources = state.religious ?? {};
  const religionControls = `<div class="religion-controls"><span>${h('religiousDays')}</span><div class="legend">${traditions.map(layer=>`<button type="button" data-layer="${layer}" aria-pressed="${ui.layers.has(layer)}"><i class="dot ${layer}"></i>${h(layer)}</button>`).join('')}</div>
    ${Object.keys(sources).length ? button('refresh-religious','refreshReligious','refresh','secondary') : ''}
    <div class="religious-notes" role="status">${sources.christian ? '<small>'+h('christianBasis')+'</small>' : ''}
    ${sources.muslim ? '<small>'+h('muslimEstimate')+'</small>' : ''}
    ${sources.jewish ? '<small>'+h(ui.religiousRequest?.year===state.year?'loading':sources.jewish.offline?'jewishOffline':'jewishSource',{source:t(sources.jewish.source)})+'</small>' : ''}</div></div>`;
  return `<div class="section-head"><div><h2 id="calendar-title">${h('calendar')}</h2><p>${h('calendarHelp')}</p><span id="calendar-keys" class="sr-only">${h('calendarKeys')}</span></div><div class="segment" aria-label="${h('view')}"><button data-view="year" type="button" aria-pressed="${ui.view==='year'}">${h('annual')}</button><button data-view="month" type="button" aria-pressed="${ui.view==='month'}">${h('monthly')}</button>${['week','gantt'].map(k=>`<button data-view="${k}" aria-pressed="${ui.view===k}">${h(k)}</button>`).join('')}</div></div>
  ${['week','gantt'].includes(ui.view) ? '<div id="mini"></div>' : ''}
  <div class="legend">${layers.map(layer=>`<button type="button" data-layer="${layer}" aria-pressed="${ui.layers.has(layer)}"><i class="dot ${layer}"></i>${h(layer)}</button>`).join('')}</div>
  ${religionControls}
  ${ui.view==='month' ? '<div class="month-nav">'+button('previous-month','previousMonth','left','icon-button',true)+button('next-month','nextMonth','right','icon-button',true)+'</div>' : ''}
  ${['week','gantt'].includes(ui.view)?extraViews(state,ui,index):`<div class="months ${ui.view==='month' ? 'single' : ''}">${(ui.view==='year' ? Array.from({length:12},(_,i)=>i) : [ui.month]).map(month => incremental && previous?.[month]===ui.monthKeys[month]?'':monthGrid(state,month,ui,index)).join('')}</div>`}`;
}
