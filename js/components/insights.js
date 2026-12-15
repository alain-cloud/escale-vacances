import {analyze} from '../modules/insights.js';
import {add,weekday} from '../modules/dates.js';
import {e,h,t,format,icon,money} from '../ui.js?v=19';

const cash=['planned','actual','forecast','availableBudget'];
function value(key,n,delta=false){
  if(n==null)return '—';
  const rounded=Math.round(n*100)/100;
  const number=new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:2}).format(rounded);
  return (delta&&rounded>0?'+':'')+(cash.includes(key)?money(rounded):number+
    (key==='coverage'?(delta?' pt':'%'):key==='efficiency'?'×':''));
}
function table(a,b){
  const line=(name,key,x,y)=>`<tr><th scope="row">${name}</th><td>${value(key,x)}</td><td>${value(key,y)}</td><td>${value(key,x==null||y==null?null:y-x,true)}</td></tr>`;
  return `<div class="compare-scroll"><table><thead><tr><th>${h('indicator')}</th><th>${a.year}</th><th>${b.year}</th><th>${h('difference')}</th></tr></thead>
  <tbody>${Object.keys(a.values).map(key=>line(h(key),key,a.values[key],b.values[key])).join('')}
  ${a.parents.map((p,i)=>['usedCP','usedRTT'].map(k=>line(e(p.name)+' · '+h(k),k,p[k],b.parents[i][k])).join('')).join('')}</tbody></table></div>`;
}
const monthName=(month,style)=>new Intl.DateTimeFormat(document.documentElement.lang,{month:style}).format(new Date(2024,month,1));
function chart(reports,metric){
  const peak=Math.max(1,...reports.flatMap(r=>r.monthly.map(m=>m[metric])));
  return `<div class="chart-key">${reports.map((r,i)=>`<span class="series-${i}">${r.year}</span>`).join('')}</div>
    ${reports[0].monthly.map((_,month)=>`<div class="pair-month"><span>${monthName(month,'short')}</span><div>
      ${reports.map((r,i)=>{
        const n=r.monthly[month][metric];
        return `<div class="series-${i}"><i style="width:${100*n/peak}%"></i><span>${value(metric,n)}</span></div>`;
      }).join('')}</div></div>`).join('')}`;
}
function heatClass(d){
  return d.blocked?'closedDay':d.free?'alreadyFree':!d.possible?'noLeave':d.score<3?'lowGain':d.score===3?'goodGain':d.score===4?'greatGain':'topGain';
}
function describe(d){
  return [d.date,d.possible?'':t(heatClass(d)),d.possible?t('breakLength',{n:d.score}):'',t(d.school==null?'unknownSchool':d.school?'schoolHolidays':'outsideSchool')].filter(Boolean).join(' · ');
}
function heat(report,weekStart,selected){
  const weekdays=Array.from({length:7},(_,i)=>new Intl.DateTimeFormat(document.documentElement.lang,{weekday:'narrow'}).format(new Date(2024,0,7+i+weekStart)));
  const months=Array.from({length:12},(_,i)=>{
    const dates=report.dates.filter(d=>Number(d.date.slice(5,7))===i+1);
    const offset=(weekday(dates[0].date)-weekStart+7)%7;
    return `<article><h4>${monthName(i,'long')}</h4><div class="heat-grid">
      ${weekdays.map(name=>'<small>'+name+'</small>').join('')}
      ${dates.map((d,j)=>`<button type="button" class="${heatClass(d)}" data-heat="${d.date}" tabindex="${selected===d.date?0:-1}" ${!j?'style="grid-column:'+(offset+1)+'"':''} aria-label="${e(describe(d))}" title="${e(describe(d))}" aria-pressed="${d.date===selected}">${Number(d.date.slice(-2))}</button>`).join('')}</div></article>`;
  }).join('');
  const best=report.dates.filter(d=>d.score>=3).sort((a,b)=>b.score-a.score).slice(0,4);
  return `${best.length?`<div class="top-dates"><strong>${h('bestDays')}</strong>${best.map(d=>`<button class="secondary" type="button" data-jump="${d.date}">${e(format(d.date,{}))} · ${h('breakLength',{n:d.score})}</button>`).join('')}</div>`:''}<div class="heat-key">${['lowGain','goodGain','greatGain','topGain','alreadyFree','closedDay','noLeave'].map(k=>`<span><i class="${k}"></i>${h(k)}</span>`).join('')}</div>
    <div id="heat-note" aria-live="polite"></div><div class="heat-months">${months}</div>`;
}

export function comparison(root,loadYear){
  let years,context,metric='charged',side=0,generation=0,controller,selected;
  const show=async state=>{
    const id=++generation;
    controller?.abort();
    controller=new AbortController();
    const target=root.querySelector('.analysis-body');
    target.innerHTML=`<p role="status">${h('loading')}</p>`;
    try{
      const plans=await Promise.all(years.map(year=>loadYear(state,year,controller.signal)));
      if(id!==generation)return;
      const reports=plans.map(analyze);
      target.innerHTML=`<div class="source-pair">${reports.map(r=>`<p><b>${r.year}</b> · ${h('sourceLine',{holidays:t(r.sources.holidays),school:t(r.sources.schoolHolidays)})}${r.complete?'':'<br>'+h('partialStats')}</p>`).join('')}</div>
        <div class="compare-panels"><section><h3>${h('annualStats')}</h3>${table(...reports)}</section>
        <section><label>${h('monthCompare')}<select id="chart-mode">${['charged','forecast','free','opportunities'].map(key=>`<option value="${key}" ${key===metric?'selected':''}>${h(key)}</option>`).join('')}</select></label><div id="pair-chart"></div></section></div>
        <p>${h('statsHelp')}</p><div class="heat-title"><h3>${h('heatmap')}</h3>
        <div class="segment">${years.map((year,i)=>`<button type="button" data-side="${i}">${year}</button>`).join('')}</div></div>
        <p>${h('heatHelp')}</p><div id="heat-view"></div>`;
      const chartMode=target.querySelector('#chart-mode');
      chartMode.onchange=()=>{metric=chartMode.value;target.querySelector('#pair-chart').innerHTML=chart(reports,metric);};
      chartMode.onchange();
      const view=target.querySelector('#heat-view');
      function select(d){
        selected=d.date;
        const previous=view.querySelector('[aria-pressed=true]');
        if(previous){previous.tabIndex=-1;previous.setAttribute('aria-pressed','false');}
        const cell=view.querySelector('[data-heat="'+selected+'"]');
        cell.tabIndex=0;
        cell.setAttribute('aria-pressed','true');
        view.querySelector('#heat-note').innerHTML=`<b>${e(format(d.date,state,true))}</b>${d.possible?'':' · '+h(heatClass(d))}
          ${d.possible?' · '+h('breakLength',{n:d.score})+' ('+e(d.start)+' → '+e(d.end)+') · '+h('members')+' — '+e(d.need.join(', ')):''}
          · ${h(d.school==null?'unknownSchool':d.school?'schoolHolidays':'outsideSchool')}`;
      }
      function paint(){
        const r=reports[side];
        target.querySelectorAll('[data-side]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===side)));
        view.innerHTML=heat(r,state.weekStart??1,selected);
        select(r.dates.find(d=>d.date===selected)??r.dates.reduce((best,d)=>best.score>=d.score?best:d));
      }
      target.querySelectorAll('[data-side]').forEach((btn,i)=>btn.onclick=()=>{side=i;paint();});
      function jump(date){
        const d=reports[side].dates.find(d=>d.date===date);
        if(!d)return;
        select(d);
        const cell=view.querySelector('[data-heat="'+date+'"]');
        cell.focus({preventScroll:true});
        cell.scrollIntoView({block:'center'});
      }
      view.onclick=event=>{
        const btn=event.target.closest('button');
        if(btn?.dataset.jump)jump(btn.dataset.jump);
        if(btn?.dataset.heat)select(reports[side].dates.find(d=>d.date===btn.dataset.heat));
      };
      view.onkeydown=event=>{
        const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[event.key];
        if(delta&&event.target.dataset.heat){event.preventDefault();jump(add(event.target.dataset.heat,delta));}
      };
      paint();
    }catch(error){if(id===generation)target.textContent=t('syncFailed');}
  };
  return state=>{
    const expanded=root.querySelector('details')?.open??(location.hash==='#compare');
    if(context!==state.year){context=state.year;years=[context===1900?1901:context-1,context];selected=null;side=1;}
    root.innerHTML=`<details ${expanded?'open':''}><summary><span>${icon('grid')} ${h('compareTitle')}</span><span>${h('heatmap')} ↓</span></summary>
      <form class="year-pair">${years.map((year,i)=>`<label>${h(i?'yearB':'yearA')}<input type="number" name="year${i}" value="${year}" min="1900" max="2199" required></label>`).join('')}
      <button class="primary" type="submit">${h('runComparison')}</button><span role="alert"></span></form>
      <div class="analysis-body"></div></details>`;
    const form=root.querySelector('form');
    form.onsubmit=event=>{
      event.preventDefault();
      const next=[Number(form.year0.value),Number(form.year1.value)];
      form.querySelector('span').textContent=next[0]===next[1]?t('differentYears'):'';
      if(next[0]===next[1])return;
      for(const input of form.querySelectorAll("input"))input.defaultValue=input.value;
      years=next;selected=null;show(state);
    };
    const details=root.querySelector('details');
    details.ontoggle=()=>{
      if(details.open&&!root.querySelector('.analysis-body').childElementCount)show(state);
    };
    if(expanded)show(state);
  };
}
