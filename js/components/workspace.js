import {button,e,h,t,icon} from '../ui.js?v=31';
import {today} from '../modules/dates.js';
import {totals,currencies} from '../modules/finance.js';
import {clashes} from '../modules/allowance.js';

function ink(background){
  const rgb=background.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const [r,g,b]=rgb.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b>.18?'#101622':'white';
}

export function tools(state,preference){
  const root=document.documentElement;
  for(const key of ['--accent','--accent-hover','--button-text'])root.style.removeProperty(key);
  if(state.accent){
    root.style.setProperty('--accent',state.accent);
    root.style.setProperty('--accent-hover',state.accent);
    root.style.setProperty('--button-text',ink(state.accent));
  }
  for(const [key,css] of Object.entries({schoolHolidays:'school',holidays:'holiday',vacations:'leave',events:'event'})){
    const bg=state.colors?.[key];
    root.style.setProperty('--'+css,bg??'');
    root.style.setProperty('--'+css+'-ink',bg?ink(bg):'');
  }
  const expanded=preference('side')==='1';
  document.body.classList.toggle('side-open',expanded);
  const links=[['planning','calendar','calendar'],['overview','dashboard','grid'],['compare','compareTitle','list'],['ponts','navBridges','sparkle'],['travel','travel','pin'],['agenda','agenda','calendar']];
  document.querySelector('#rail').setAttribute('aria-label',t('navigation'));
  const launch=preference('guided')!=='1';
  const now=today();
  const next=state.vacations.filter(v=>['cp','rtt','trip'].includes(v.type)&&v.status!=='rejected'&&v.end>=now).sort((a,b)=>a.start.localeCompare(b.start))[0];
  const count=next?Math.max(0,(Date.parse(next.start)-Date.parse(now))/86400000):null;
  const booked=state.vacations.filter(v=>v.start.startsWith(state.year+'-')&&v.status!=='rejected').map(totals);
  const ceiling=state.annual?.[state.year]?.cap;
  const over=booked.filter(x=>x.excess).length+Number(ceiling!=null&&booked.reduce((sum,x)=>sum+x.total,0)>ceiling);
  const problems=state.vacations.filter(v=>v.status!=='rejected'&&v.start.startsWith(state.year+'-')&&clashes(state,v).length);
  document.querySelector('#rail').innerHTML=`<button class="secondary" data-action="side" aria-expanded="${expanded}" aria-label="${h('navigation')}">${icon('list')}<span>${h('navigation')}</span></button>
    ${links.filter(([id])=>!state.hiddenSections?.includes(id==='ponts'?'sidebar':id)).map(([id,k,ic])=>`<a href="#${id}" title="${h(k)}" aria-label="${h(k)}">${icon(ic)}<span>${h(k)}</span></a>`).join('')}
    ${button('finance','finance','compass','secondary',true)}${button('guide','guide','sparkle','secondary',true)}`;
  for(const btn of document.querySelectorAll('#rail button[title]')){
    const label=document.createElement('span');label.textContent=btn.title;btn.append(label);
  }
  document.querySelector('#rail').onclick=event=>{
    const a=event.target.closest('a');
    if(a)document.querySelector(a.hash+'>details')?.setAttribute('open','');
  };
  document.querySelector('#tools').innerHTML=`
    ${next?`<span class="countdown">${icon('calendar')} ${count?h('daysUntil',{n:count}):h('ongoing')} · ${e(next.title)}</span>`:''}
    ${launch?button('wizard','setup','sparkle','primary'):''}
    ${button('finance','finance','compass','secondary')}
    ${over?`<button class="danger" data-action="finance">${h('overBudget')} · ${over}</button>`:''}
    ${problems.length?`<button class="danger" data-action="issues">${h('collision')} · ${problems.length}</button>`:''}
    ${button('guide','guide','list','secondary')}`;
  return problems;
}

export function help(){
  return `<div class="finances">${button('wizard','setup','sparkle','primary')}
    ${[['calendar','calendarHelp','create-leave','newPlan'],['annualPlan','simHelp','annual','dashboard'],['finance','splitHelp','finance','finance'],['copies','backupHelp','backups','copies']].map(([key,info,action,label])=>
    `<details><summary>${h(key)}</summary><p>${h(info)}</p>${button(action,label,'arrow','secondary')}</details>`).join('')}
    <details open><summary>${h('changes')}</summary>${['30','29','28','27','26','25','24','23','22','21','20'].map(n=>`<p><b>v${n[0]}.${n[1]}</b> · ${h('history'+n)}</p>`).join('')}</details></div>`;
}
export function wizard(state,open,done){
  let i=0;
  const values={year:state.year,zone:state.zone,theme:state.theme??'light',currency:state.currency??'EUR'};
  const select=(name,options)=>`<label>${h(name)}<select name="${name}">${options.map(x=>`<option value="${x}" ${x===values[name]?'selected':''}>${['light','dark','system'].includes(x)?h(x):x}</option>`).join('')}</select></label>`;
  function step(){
    open(t('setup')+' · '+(i+1)+'/3',`<form id="wizard"><p>${h('step'+i)}</p>
      ${i===0?`<label>${h('year')}<input name="year" type="number" min="1900" max="2199" required value="${values.year}"></label>`+(state.customArea?e(state.customArea):select('zone',['A','B','C','Corse','DROM'])):
      i===1?select('theme',['system','light','dark'])+select('currency',currencies):
      `<p>${values.year} · ${e(state.customArea||values.zone)} · ${values.currency} · ${h(values.theme)}</p><p>${h('currencyHelp')}</p>`}
      <div class="form-actions">${i?'<button type="button" class="secondary" id="back">'+h('back')+'</button>':''}<button class="primary">${h(i===2?'save':'continueSetup')}</button></div></form>`);
    const form=document.querySelector('#wizard');
    const capture=()=>Object.assign(values,Object.fromEntries(new FormData(form)));
    if(i)form.querySelector('#back').onclick=()=>{capture();i--;step();};
    form.onsubmit=event=>{
      event.preventDefault();capture();
      if(i===2)done({...values,year:Number(values.year)});
      else {i++;step();}
    };
  }
  step();
}

export function widgets(root,preference){
  const grid=root.querySelector('.metrics');
  const items=[...grid.children];
  const parse=key=>(preference(key)||'').split(',').filter(Boolean).map(Number).filter(n=>Number.isInteger(n)&&items[n]);
  const order=[...new Set([...parse('widgetOrder'),...items.keys()])],hidden=new Set(parse('widgetHidden'));
  const config=document.createElement('details');
  config.className='widget-select';
  config.innerHTML=`<summary>${h('widgets')}</summary><div class="weekday-options">${items.map((item,i)=>`<label class="inline"><input type="checkbox" value="${i}" ${hidden.has(i)?'':'checked'}>${e(item.querySelector('small').textContent)}</label>`).join('')}</div></details>`;
  grid.before(config);
  const paint=()=>order.forEach(i=>{items[i].hidden=hidden.has(i);grid.append(items[i]);});
  const move=(from,to)=>{
    if(!order.includes(from)||from===to)return;
    const dest=order.indexOf(to);
    order.splice(order.indexOf(from),1);order.splice(dest,0,from);
    preference('widgetOrder',order.join(','));paint();
  };
  config.onchange=({target})=>{
    const i=Number(target.value);
    if(target.checked)hidden.delete(i);else hidden.add(i);
    preference('widgetHidden',[...hidden].join(','));paint();
  };
  items.forEach((item,i)=>{
    item.draggable=true;
    const wide='wide'+i;
    item.classList.toggle('wide29',preference(wide)==='1');
    item.insertAdjacentHTML('beforeend',`<button class="widget-handle" title="${h('reorder')}" aria-label="${h('reorder')}">⠿</button>`);
    const size=document.createElement('button');
    size.className='size29';size.textContent='↔';size.setAttribute('aria-label',t('resize'));
    size.onclick=()=>preference(wide,item.classList.toggle('wide29')?'1':'0');
    item.append(size);
    item.querySelector('button').onclick=()=>{
      const visible=order.filter(j=>!hidden.has(j));
      move(i,visible[(visible.indexOf(i)+1)%visible.length]);
    };
    item.ondragstart=ev=>ev.dataTransfer.setData('application/x-escale',String(i));
    item.ondragover=ev=>ev.preventDefault();
    item.ondrop=ev=>{ev.preventDefault();const n=ev.dataTransfer.getData('application/x-escale');if(n!=='')move(Number(n),i);};
  });
  paint();
}
