import {summary,activeLeave} from '../modules/annual.js';
import {today,add} from '../modules/dates.js';
import {e,h,money,format,range,icon} from '../ui.js?v=31';

const number=(key,value,step='0.01')=>`<label><span>${h(key)}</span><input type="number" min="0" name="${key}" step="${step}" value="${e(value)}"></label>`;
const dateList=(dates,state)=>{
  const groups=[];
  for(const d of dates){
    const last=groups.at(-1);
    if(last && add(last.end,1)===d) last.end=d;
    else groups.push({start:d,end:d});
  }
  return groups.map(g=>e(range(g,state))).join(' · ');
};
export function optimization(stats){
  if(!stats.efficiency)return null;
  const efficiency=Math.min(1,stats.efficiency/3);
  const coverage=stats.school.length?1-stats.gaps.length/stats.school.length:null;
  return Math.round(100*(coverage==null?efficiency:efficiency*.6+coverage*.4));
}
export function dashboard(state,expanded) {
  const now=today(), stats=summary(state), prior=summary({...state,year:state.year-1});
  const config=state.annual?.[state.year]??{daily:0,reserve:0,priority:true};
  const next=stats.entries.filter(v=>activeLeave(v)&&v.end>=now).sort((a,b)=>a.start.localeCompare(b.start))[0];
  const due=stats.entries.filter(v=>v.due && v.due>=now).sort((a,b)=>a.due.localeCompare(b.due));
  const peak=Math.max(1,...stats.monthly.flatMap(m=>[m.actual,m.planned]));
  const coverage=stats.school.length?Math.round(100*(1-stats.gaps.length/stats.school.length))+'%':'—';
  const score=optimization(stats);
  const metric=(label,value,note)=>`<div>${['coverage','score'].includes(label)&&parseInt(value)>=0?`<i class="ring29" style="--pct:${parseInt(value)}%" aria-hidden="true"></i>`:''}<small>${h(label)}</small><strong>${value}</strong><span>${note}</span></div>`;
  const monthName=new Intl.DateTimeFormat(document.documentElement.lang,{month:'short'});
  return `<details ${expanded?'open':''}>
    <summary><span>${icon('compass')} ${h('dashboard')} · ${state.year}</span><span>${h('annualPlan')} ↓</span></summary>
    <div class="metrics">
    ${metric('nextBreak',next?next.start<=now?h('ongoing'):h('daysUntil',{n:(Date.parse(next.start)-Date.parse(now))/86400000}):'—',next?e(next.title)+' · '+e(range(next,state)):h('noBooking'))}
    ${metric('forecast',money(stats.forecast),config.cap==null?h('noCap'):h('remaining')+' '+money(config.cap-stats.forecast))}
    ${metric('coverage',coverage,h('gapCount',{n:stats.gaps.length}))}
    ${metric('efficiency',stats.efficiency?'× '+stats.efficiency.toFixed(2):'—',h('efficiencyHelp'))}
    ${metric('score',score==null?'—':score+' / 100',h('scoreHelp'))}
    </div>
    <div class="insights">
    <article><h3>${h('spending')}</h3>
    <p>${h('planned')} ${money(stats.planned)} · ${h('actual')} ${money(stats.actual)}</p>
    <div class="bars">${stats.monthly.map((m,i)=>{
      const name=monthName.format(new Date(state.year,i,1));
      const title=name+' · '+h('planned')+' '+money(m.planned)+' · '+h('actual')+' '+money(m.actual);
      return `<button type="button" data-spend="${title}" title="${title}" aria-label="${title}"><span><i style="height:${100*m.planned/peak}%"></i><i style="height:${100*m.actual/peak}%"></i></span>${e(name)}</button>`;
    }).join('')}</div>
    <output id="month-total">${h('selectMonth')}</output>
    <p>${state.year-1} · ${h('planned')} ${money(prior.planned)} · ${h('actual')} ${money(prior.actual)}</p>
    <p>${h('forecastHelp')}</p></article>
    <article><h3>${h('balances')}</h3>
    ${stats.parents.map(p=>`<p><b>${e(p.name)}</b> · ${h('cpShort')} ${p.cp} · RTT ${p.rtt}</p>`).join('')||h('emptyParents')}
    <h3>${h('upcoming')}</h3>
    ${[...stats.entries.filter(v=>v.start>=now&&activeLeave(v)).map(v=>({v,d:v.start})),...due.map(v=>({v,d:v.due,payment:true}))].sort((a,b)=>a.d.localeCompare(b.d)).map(({v,d,payment})=>`<button class="due-link" data-edit="vacations" data-id="${e(v.id)}">${e(format(d,state))} · ${e(v.title)} · ${h(payment?'due':v.status??'approved')}</button>`).join('')||'<p>'+h('noBooking')+'</p>'}
    </article></div>
    <details class="gaps"><summary>${h('gapCount',{n:stats.gaps.length})}</summary><p>${h('coverageHelp')}</p><p>${dateList(stats.gaps,state)}</p></details>
    ${!stats.school.length||state.schoolPending?'<p class="warning">'+h('incomplete')+'</p>':''}
    <form id="annual-form"><h2>${icon('sparkle')} ${h('annualPlan')}</h2>
    <p>${h('annualHelp')}</p><p>${h('strategyHelp')}</p>
    <div class="annual-grid">${number('cap',config.cap)}${number('daily',config.daily)}${number('reserve',config.reserve,'1')}</div>
    <div class="annual-grid">${['priority','summer','care'].map(k=>`<label class="inline"><input name="${k}" type="checkbox" ${config[k]?'checked':''}>${h(k)}</label>`).join('')}</div>
    <details class="variants"><summary>${h('customPlans')}</summary><p>${h('simHelp')}</p>
    <div class="annual-grid">${['maximum','balanced','saveDays'].map((k,i)=>`<fieldset><legend>${h(k)}</legend>
      ${['maxDays','cap','daily'].map(key=>number(key,config.variants?.[i]?.[key],key==='maxDays'?'1':'0.01').replace('name="'+key+'"','name="'+key+i+'"')).join('')}</fieldset>`).join('')}</div></details>
    <button class="primary" type="submit" value="preview">${h('simulate')}</button>
    <button class="secondary" type="submit" value="save">${h('compare')}</button></form>
    <div id="comparisons" aria-live="polite"></div></details>`;
}

export function comparisons(results,state){
  return results.map((r,i)=>`<article><h3>${h(r.strategy)}</h3>
    ${r.error?'<p>'+h(r.error)+'</p>':`
    <strong>${h('breakTotal',{n:r.duration,count:r.breaks.length})}</strong>
    <p>${h('extra')} ${money(r.cost)} · ${h('gapCount',{n:r.gaps.length})}</p>
    ${r.people.map(p=>`<p>${e(p.name)} · ${h('usedDays',{n:p.used})} (${h('cpShort')} ${p.usedCP} / RTT ${p.usedRTT}) · ${h('remaining')} ${h('cpShort')} ${p.cp} / RTT ${p.rtt}</p>`).join('')}
    <details><summary>${h('previewPlan')}</summary>
    ${r.rows.map(row=>`<p>${e(range(row,state))} · ${e(r.people.find(p=>p.id===row.members[0]).name)} · ${h(row.type)}${row.care?' · '+h('childcare'):''}</p>`).join('')}</details>
    <button type="button" class="secondary" data-apply="${i}">${h('applyPlan')}</button>`}</article>`).join('');
}
