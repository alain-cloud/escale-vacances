import {remote,offline} from '../modules/network39.js';
import {currencies,categories,totals,fuel} from '../modules/finance.js';

import {e,h,t,money,button} from '../ui.js?v=31';

const numeric=(name,value='',step='0.01')=>`<label><span>${h(name)}</span><input type="number" min="0" max="10000000000" step="${step}" name="${name}" value="${e(value)}"></label>`;
export function party(p={}){
  return `<div class="payer"><label>${h('payer')}<input name="payer" maxlength="100" required value="${e(p.name)}"></label>
    <label>${h('shares')}<input type="number" min="1" max="1000" required name="shares" value="${p.shares??1}"></label>
    ${numeric('deposit',p.deposit)}${numeric('paid',p.paid)}
    <button type="button" class="danger" data-remove-party>${h('remove')}</button></div>`;
}
export function financeForm(v){
  const f=v.finance??{};
  return `<details class="wallet"><summary>${h('wallet')}</summary>
    <div class="form-grid">${numeric('limit',f.limit??'')}${numeric('savedFunds',f.saved)}${numeric('monthlyGoal',f.monthly)}</div>
    <p>${h('splitHelp')}</p><div id="payers">${(f.parties??[]).map(party).join('')}</div>
    ${button('participants','participantsAuto','users','secondary')}${button('payer','addPayer','plus','secondary')}
    <div id="split-result" aria-live="polite"></div></details>`;
}
export function readFinance(form){
  const num=k=>Number(form.elements[k].value);
  return {limit:form.elements.limit.value===''?null:num('limit'),saved:num('savedFunds'),monthly:num('monthlyGoal'),
    parties:[...form.querySelectorAll('.payer')].map(row=>{
      const get=k=>row.querySelector('[name="'+k+'"]').value;
      return {name:get('payer').trim(),shares:Math.max(1,Number(get('shares'))),deposit:Number(get('deposit')),paid:Number(get('paid'))};
    })};
}
export function splitHTML(v){
  const x=totals(v);
  return `<p>${h('paidTotal')} <b>${money(x.paid)}</b> · ${h(x.remaining<0?'overpaid':'outstanding')} <b>${money(Math.abs(x.remaining))}</b></p>
  <p>${h('toSave')} ${money(x.needed)} ${x.months?' · '+h('monthsNeeded',{n:x.months}):''}</p>
  ${x.excess?'<strong class="warning">'+h('overBudget')+' '+money(x.excess)+'</strong>':''}
  ${x.rows.map(r=>`<p>${e(r.name)} · ${h('shareCost')} ${money(r.share)}</p>`).join('')}
  ${x.transfers.map(r=>`<p><b>${e(r.from)} → ${e(r.to)}</b> · ${money(r.amount)}</p>`).join('')}`;
}
const entries=state=>state.vacations.filter(v=>v.status!=='rejected'&&v.start.startsWith(state.year+'-'));
export async function exportExpenses(state,exportFile){
  const {workbook}=await import('../modules/workbook.js');
  const rows=[['title','destination','start','currency',...categories,'planned','actual','limit','deposit','paidTotal','outstanding','payer','shareCost','paid'].map(k=>t(k))];
  for(const v of entries(state)){
    const x=totals(v);
    rows.push([v.title,v.travel?.destination,v.start,state.currency??'EUR',...categories.map(k=>v.budget?.[k]??0),x.planned,v.actual,v.finance?.limit,x.rows.reduce((s,p)=>s+p.deposit,0),x.paid,x.remaining]);
    for(const p of x.rows)rows.push([v.title,...Array(rows[0].length-4).fill(''),p.name,p.share,p.deposit+p.paid]);
  }
  return exportFile('Escale-'+state.year+'.xlsx',workbook(rows),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
export function financePanel(state){
  const list=entries(state).sort((a,b)=>totals(a).total-totals(b).total);
  const amounts=categories.map(k=>list.reduce((s,v)=>s+(v.budget?.[k]??0),0));
  const cap=state.annual?.[state.year]?.cap,forecast=list.reduce((s,v)=>s+totals(v).total,0);
  const currency=state.currency??'EUR';
  const select=(k,c)=>`<label>${h(k)}<select name="${k}">${currencies.map(code=>`<option ${c===code?'selected':''}>${code}</option>`).join('')}</select></label>`;
  return `<div class="finances"><details open><summary>${h('costs')} · ${state.year}</summary>
  <p>${h('forecast')} <b>${money(forecast)}</b> ${cap!=null&&forecast>cap?'<strong class="warning">'+h('overBudget')+' '+money(forecast-cap)+'</strong>':''}</p>
  <h3>${h('planned')}</h3>${categories.map((k,i)=>`<label class="bar-row">${h(k)}<progress value="${amounts[i]}" max="${Math.max(...amounts,1)}"></progress>${money(amounts[i])}</label>`).join('')}
  ${button('xlsx','excel','download','secondary')}</details>
  <details open><summary>${h('destinations')}</summary>
  ${list.map(v=>`<details><summary>${e(v.travel?.destination||v.title)} · ${money(totals(v).total)} ${totals(v).excess?h('overBudget'):''}</summary>
    <p>${e(v.title)} · ${v.start} ${v.finance?.limit!=null?h('limit')+' '+money(v.finance.limit):''}</p>${splitHTML(v)}
    <button data-edit="vacations" data-id="${e(v.id)}" class="secondary">${h('edit')}</button></details>`).join('')||h('noBooking')}
  <div id="quotes">${[1,2,3].map(i=>`<div class="quote"><label>${h('destination')} ${i}<input name="place"></label>${numeric('estimate')}</div>`).join('')}</div>
  <output id="cheapest"></output></details>
  <details><summary>${h('fuel')}</summary><div class="form-grid">${numeric('distance')}${numeric('consumption')}${numeric('priceL','','0.001')}</div><output id="fuelTotal"></output></details>
  <details><summary>${h('converter')}</summary><p>${h('rateHelp')}</p>
  <div class="form-grid">${numeric('amountFX',100)}${select('baseFX',currency)}${select('quoteFX',currency==='USD'?'EUR':'USD')}</div>
  <button class="secondary" id="convert">Frankfurter · ${h('refresh')}</button><output id="conversion" role="status"></output></details></div>`;
}
export function bindFinance(root){
  const field=k=>root.querySelector('[name="'+k+'"]').value;
  const rate=root.querySelector('#conversion');
  let generation=0;
  let currentRate;
  async function convert(){
    const a=field('baseFX'),b=field('quoteFX'),id=++generation;
    const key='escale-rate:'+a+b;
    currentRate=null;
    let data,offline=false;
    rate.textContent=t('loading');
    if(a===b)data={rate:1,date:''};
    else try{
      const res=await remote('https://api.frankfurter.dev/v2/rate/'+a+'/'+b,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)});
      if(!res.ok)throw Error();
      data=await res.json();
      if(!(data.rate>0))throw Error();
      try{localStorage.setItem(key,JSON.stringify(data));}catch{}
    }catch{
      offline=true;data=null;
      try{data=JSON.parse(localStorage.getItem(key));}catch{}
    }
    if(id!==generation)return;
    if(data?.rate>0)currentRate=data;
    rate.textContent=data?.rate>0?new Intl.NumberFormat(document.documentElement.lang,{style:'currency',currency:b}).format(Number(field('amountFX'))*data.rate)+' · '+data.date+(offline?' · '+t('cache'):''):t('syncFailed');
  }
  root.querySelector('#convert').onclick=convert;
  let timer;
  root.oninput=event=>{
    if(event.target.name.endsWith('FX')){
      if(event.target.name==='amountFX'&&currentRate){
        const value=new Intl.NumberFormat(document.documentElement.lang,{style:'currency',currency:field('quoteFX')}).format(Number(field('amountFX'))*currentRate.rate);
        rate.textContent=[value,...rate.textContent.split(' · ').slice(1)].join(' · ');
        return;
      }
      currentRate=null;
      generation++;clearTimeout(timer);timer=setTimeout(convert,350);return;
    }
    const n=k=>Math.max(0,Number(field(k)));
    root.querySelector('#fuelTotal').textContent=money(fuel(n('distance'),n('consumption'),n('priceL')));
    const quotes=[...root.querySelectorAll('.quote')].map(row=>[...row.querySelectorAll('input')].map(el=>el.value))
      .filter(([name,cost])=>name&&cost!==''&&Number(cost)>=0).sort((a,b)=>a[1]-b[1]);
    root.querySelector('#cheapest').textContent=quotes.map(([name,cost])=>name+' · '+money(Number(cost))+' (+'+money(cost-quotes[0][1])+')').join(' / ');
  };
}
