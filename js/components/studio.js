import {landscape} from './landscape.js';
import {today,add,bounds,weekday,days,overlaps} from '../modules/dates.js';
import {occurrences} from '../modules/optimizer.js';
import {e,h,t,button,icon,format,money} from '../ui.js?v=29';
import {totals} from '../modules/finance.js';
import {atHome,shift} from '../modules/rhythm.js';

const $=s=>document.querySelector(s);
const monthName=(year,m)=>new Date(year,m,1).toLocaleDateString(document.documentElement.lang,{month:'long'});
export function hero(plan,season,zone){
  const now=today();
  const next=plan.vacations.filter(v=>v.status!=='rejected'&&v.end>=now&&(v.travel||v.type==='trip')).sort((a,b)=>a.start.localeCompare(b.start))[0];
  const place=next?.travel?.destination;
  const title=plan.headline||(next?(place||next.title):t('hero',{year:plan.year}));
  const n=next?Math.max(0,(Date.parse(next.start)-Date.parse(now))/86400000):0;
  let scene=season;
  if(season==='winter'&&now.slice(5,7)==='12')scene='festive';
  if(place)scene=/ski|alpe|montagne|chamonix|zermatt/i.test(place)?'winter':/plage|corse|nice|tunis|bali|mallorca|ibiza/i.test(place)?'summerBanner':'city';
  const limit=next?.finance?.limit;
  $('#intro').dataset.scene=scene;
  return landscape(scene)+`<div class="intro-main"><div class="zone-pill">${icon('pin')}${h(season)} · ${plan.customArea?e(zone):h('franceZone',{zone})}</div>
    <h1>${e(title)}</h1><p>${next?e([plan.headline?place||next.title:'',n?t('daysUntil',{n}):t('ongoing'),next.start,limit!=null?t('remaining')+' '+money(limit-totals(next).paid):''].filter(Boolean).join(' · ')):h('invite')}</p>
    ${place?`<button class="sky" data-place="${e(place)}" data-action="atlas" data-id="${e(next.id)}">${h('atlas')} ↗</button>`:''}</div>`;
}

export function shortcuts(state,preference){
  $('#tools').insertAdjacentHTML('beforeend',button('careDesk','careDesk','users','secondary')+button('privacy','privacy','settings','secondary')+button('performance','performance','sparkle','secondary'));
  $('#quick').innerHTML=`<div hidden>${[['create-leave','newPlan'],['create-event','newEvent'],['new-trip','newTrip'],['search','search']].map(([a,k])=>button(a,k,'plus','secondary')).join('')}</div>
    <button class="primary" aria-label="${h('quick')}" aria-expanded="false">${icon('plus')}</button>`;
  const toggle=$('#quick>button');
  $('#quick').onclick=ev=>{
    const expanded=toggle.contains(ev.target)&&$('#quick>div').hidden;
    $('#quick>div').hidden=!expanded;toggle.setAttribute('aria-expanded',expanded);
  };
  const split=$('#split');
  function resize(value){
    const n=Math.max(235,Math.min(460,Number(value)||300));
    document.documentElement.style.setProperty('--side-width',n+'px');
    split.setAttribute('aria-valuenow',n);
    preference('sideWidth',n);
  }
  split.setAttribute('aria-label',t('resize'));
  resize(preference('sideWidth'));
  split.onpointerdown=ev=>split.setPointerCapture(ev.pointerId);
  split.onpointermove=ev=>{
    if(split.hasPointerCapture(ev.pointerId))resize(Math.round($('.dashboard').getBoundingClientRect().right-ev.clientX));
  };
  split.onkeydown=ev=>{
    if(['ArrowRight','ArrowLeft'].includes(ev.key)){
      ev.preventDefault();resize(Number(split.getAttribute('aria-valuenow'))+(ev.key==='ArrowRight'?-15:15));
    }
  };
}
export function mini(state,ui,index,go){
  const m=ui.month,start=state.year+'-'+String(m+1).padStart(2,'0')+'-01';
  const offset=(weekday(start)-(state.weekStart??1)+7)%7;
  const root=$('#mini');
  root.innerHTML=`<div><button aria-label="${h('previousMonth')}" data-step="-1">‹</button><b>${e(monthName(state.year,m))} ${state.year}</b><button aria-label="${h('nextMonth')}" data-step="1">›</button></div>
    <section>${Array.from({length:42},(_,i)=>{
      const d=add(start,i-offset);
      return d.slice(0,7)===start.slice(0,7)?`<button data-mini="${d}" class="${index.get(d)?.vacations.length?'booked':''}" aria-label="${e(format(d,state,true))}" aria-pressed="${d===(ui.focus??today())}">${Number(d.slice(8))}</button>`:'<span></span>';
    }).join('')}</section>`;
  root.onclick=ev=>{
    const {mini:date,step}=ev.target.dataset;
    if(step){ui.month=(m+12+Number(step))%12;mini(state,ui,index,go);}
    if(date)go(date);
  };
}

export function extraViews(state,ui,index){
  const focus=ui.focus?.startsWith(state.year+'-')?ui.focus:today().startsWith(state.year+'-')?today():state.year+'-01-01';
  const first=add(focus,-((weekday(focus)-(state.weekStart??1)+7)%7));
  const controls=`<div class="period-actions"><button data-action="prevWeek" class="secondary">← ${h('week')}</button><b>${first} – ${add(first,6)}</b><button data-action="nextWeek" class="secondary">${h('week')} →</button></div>`;
  if(ui.view==='week')return controls+`<div class="weekly">${[...days(first,add(first,6))].map(d=>{
    const row=index.get(d);
    if(!row)return `<span>${d}</span>`;
    return `<button class="week-card" data-date="${d}"><b>${e(format(d,state,true))}</b>
      ${Object.entries(row).filter(([k])=>ui.layers.has(k)).flatMap(([,items])=>items.map(v=>`<span>${e(v.name??v.title)}</span>`)).join('')}
      <small>${state.family.map(p=>e(p.name)+' · '+h(p.role==='child'?(atHome(p,d)?'custody':'away'):({N:'nightShift',D:'atWork','-':'available'}[shift(p,d)]))).join('<br>')}</small></button>`;
  }).join('')}</div>`;
  const year=bounds(state.year);
  const items=['vacations','events','exclusions','schoolHolidays'].filter(k=>ui.layers.has(k)).flatMap(k=>
    (k==='events'?occurrences(state.events,year):state[k]).filter(v=>v.status!=='rejected'&&overlaps(v,year)).map(v=>({...v,k}))).sort((a,b)=>a.start.localeCompare(b.start));
  const pos=d=>(Date.parse(d)-Date.parse(year.start))/(Date.parse(add(year.end,1))-Date.parse(year.start))*100;
  return `<div class="gantt" tabindex="0"><div><div class="axis">${Array.from({length:12},(_,i)=>`<span style="left:${pos(state.year+'-'+String(i+1).padStart(2,'0')+'-01')}%">${e(monthName(state.year,i))}</span>`).join('')}</div>
  ${items.map(v=>{
    const start=v.start<year.start?year.start:v.start,left=pos(start);
    return `<button data-day-link="${start}" title="${e(v.title??v.name)} · ${v.start} – ${v.end}"><strong>${e(v.title??v.name)}</strong><span><i class="${v.k}" style="left:${left}%;width:${Math.min(100,pos(add(v.end,1)))-left}%"></i></span></button>`;
  }).join('')||h('noBooking')}</div></div>`;
}
