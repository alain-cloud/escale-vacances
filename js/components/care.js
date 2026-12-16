import {e,h,t,money,button} from '../ui.js?v=29';
import {today,valid} from '../modules/dates.js';
import {carePlan} from '../modules/care.js';
import {canUse} from '../modules/allowance.js';

const input=(name,value='',type='text',extra='')=>`<label>${h(name)}<input name="${name}" type="${type}" value="${e(value)}" ${extra}></label>`;
const price=(name,n)=>input(name,n??0,'number','min="0" step="0.01" required');
const select=(name,options,current)=>`<label>${h(name)}<select name="${name}">${options.map(([k,label])=>`<option value="${k}" ${k===current?'selected':''}>${label}</option>`).join('')}</select></label>`;
const weekdays=Array.from({length:7},(_,i)=>new Date(Date.UTC(2024,0,7+i)));
function helper(p,year){
  return `<fieldset class="provider"><div class="form-grid">${input('name',p.name,'text','required maxlength="80"')}
    ${select('kind',[['relative',h('relative')],['center',h('center')]],p.kind)}
    ${input('start',p.start??year+'-01-01','date','required')}${input('end',p.end??year+'-12-31','date','required')}${price('dayFee',p.price)}</div>
    <div class="weekday-options">${weekdays.map((d,i)=>`<label class="inline"><input name="week" type="checkbox" value="${i}" ${(p.week??[1,2,3,4,5]).includes(i)?'checked':''}>${d.toLocaleDateString(document.documentElement.lang,{weekday:'short',timeZone:'UTC'})}</label>`).join('')}</div>
    <button class="danger" type="button" data-drop>${h('remove')}</button></fieldset>`;
}
export function configure(state,open,commit,show){
  open(t('patterns'),`<form id="patterns"><p>${h('patternHelp')}</p>
    ${state.family.map(p=>`<fieldset class="rhythm-person"><legend>${e(p.name)}</legend>
    <div class="form-grid">${input('anchor',p.anchor??p.custody??state.year+'-01-01','date','required')}
    ${p.role==='parent'?input('rotation',p.rotation??'','text','maxlength="56" pattern="[DN\\-]{1,56}"')+
      input('country',p.country??'','text','maxlength="60"')+input('closed',p.closed?.join(', ')??''):
      input('custodyCycle',p.custodyCycle??'','text','maxlength="56" pattern="[01]{1,56}"')+
      select('schoolZone',[['',h('defaultZone')],...['A','B','C'].map(z=>[z,z]),['custom',h('manual')]],p.schoolZone)+
      input('periods',p.periods?.map(x=>x.start+'/'+x.end).join(', ')??'')}
    </div></fieldset>`).join('')}
    <h3>${h('providers')}</h3><p>${h('costHelp')}</p>${price('careRate',state.careRate)}
    <div id="providers">${(state.helpers??[]).map(p=>helper(p,state.year)).join('')}</div>
    <button type="button" class="secondary" id="add-provider">${h('add')}</button>
    <p class="form-error" role="alert"></p><button class="primary">${h('save')}</button></form>`);
  const form=document.querySelector('#patterns');
  form.querySelector('#add-provider').onclick=()=>form.querySelector('#providers').insertAdjacentHTML('beforeend',helper({},state.year));
  form.onclick=ev=>ev.target.closest('[data-drop]')?.closest('fieldset').remove();
  form.onsubmit=ev=>{
    ev.preventDefault();
    try{
      const get=(row,k)=>row.querySelector('[name="'+k+'"]').value.trim();
      const list=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
      const family=[...form.querySelectorAll('.rhythm-person')].map((row,i)=>{
        const p=state.family[i],field=k=>get(row,k);
        const rules=p.role==='parent'?{rotation:field('rotation'),country:field('country'),closed:list(field('closed'))}:
          {custodyCycle:field('custodyCycle'),schoolZone:field('schoolZone'),periods:list(field('periods')).map(s=>{
            const [start,end,...rest]=s.split('/');if(rest.length||!valid(start)||!valid(end))throw Error();
            return {start,end};
          })};
        return {...p,...rules,anchor:field('anchor')};
      });
      const helpers=[...form.querySelectorAll('.provider')].map(row=>({
        name:get(row,'name'),kind:get(row,'kind'),start:get(row,'start'),end:get(row,'end'),price:Number(get(row,'dayFee')),
        week:[...row.querySelectorAll('[name=week]:checked')].map(x=>Number(x.value))
      }));
      commit({...state,family,helpers,careRate:Number(form.elements.careRate.value)});
      show();
    }catch{form.querySelector('[role=alert]').textContent=t('patternError');}
  };
}

export function care(state,open,edit,configure){
  const report=carePlan(state),{rows,parents,metrics}=report;
  const now=today();
  open(t('careDesk')+' · '+state.year,`<div id="care">
    <button id="patternButton" class="primary">${h('patterns')}</button>
    <p>${h('careInfo')}</p>
    <div class="score-grid">${Object.entries(metrics).map(([k,v])=>`<article><small>${h(k)}</small><b>${v==null?'—':v+(['longest','together'].includes(k)?' d':' %')}</b></article>`).join('')}</div>
    <p>${h('careBill')} <b>${money(report.spent)}</b> · ${h('withTrips')} <b>${money(report.total)}</b></p>
    ${report.unknown?'<p class="warning">'+h('incomplete')+'</p>':''}
    <div class="form-grid"><label>${h('monthly')}<select id="careMonth"><option value="">${h('annual')}</option>${Array.from({length:12},(_,i)=>`<option value="${String(i+1).padStart(2,'0')}">${new Date(2026,i,1).toLocaleDateString(document.documentElement.lang,{month:'long'})}</option>`).join('')}</select></label>
    <label class="inline"><input type="checkbox" id="gapsOnly">${h('gapsOnly')}</label></div>
    <div class="care-scroll"><table><thead><tr><th>${h('date')}</th>${parents.map(p=>`<th>${e(p.name)}</th>`).join('')}<th>${h('childrenHere')}</th><th>${h('solution')}</th></tr></thead><tbody></tbody></table></div>
    <h3>${h('ideasCare')}</h3><p>${h('ideasHelp')}</p><div id="careIdeas"></div></div>`);
  const root=document.querySelector('#care');
  root.querySelector('#patternButton').onclick=configure;
  const draw=()=>{
    const month=root.querySelector('select').value;
    const visible=rows.filter(r=>(!month||month===r.date.slice(5,7))&&(!root.querySelector('input').checked||['needCare','checkRemote'].includes(r.solution)));
    root.querySelector('tbody').innerHTML=visible.map(r=>`<tr><th>${r.date}</th>${r.status.map(s=>`<td>${h(s.key)}${s.free===1?' · AM':s.free===2?' · PM':''}</td>`).join('')}<td>${r.need.map(p=>e(p.name)).join(', ')}</td>
      <td class="${r.solution}">${r.helper?e(r.helper.name):h(r.solution)}${r.cost?' · '+money(r.cost):''}</td></tr>`).join('')||`<tr><td colspan="${3+parents.length}">—</td></tr>`;
    const ideas=visible.filter(r=>r.candidate&&r.date>=now).sort((a,b)=>b.cost-a.cost||a.date.localeCompare(b.date)).slice(0,5);
    root.querySelector('#careIdeas').innerHTML=ideas.map((r,i)=>`<button class="due-link" data-proposal="${i}">${r.date} · ${e(r.candidate.name)} · ${h('childcare')} · ${h('saving')} ${money(r.cost)}</button>`).join('')||h('emptyIdeas');
    root.querySelectorAll('[data-proposal]').forEach(btn=>btn.onclick=()=>{
      const {date,candidate:p}=ideas[btn.dataset.proposal];
      edit('vacations',{start:date,end:date,members:[p.id],type:canUse(p,'cp',date)?'cp':'rtt',title:t('childcare')});
    });
  };
  root.onchange=draw;draw();
}
