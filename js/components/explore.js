import {searchRows} from '../modules/explore.js';
import {leaveTypes} from '../modules/optimizer.js';
import {e,h,t,icon,money} from '../ui.js?v=31';

export function searchDialog(state,open,edit,details){
  const select=(name,label,values,all=true)=>`<label>${h(label)}<select name="${name}">
    ${all?`<option value="">${h('anyOption')}</option>`:''}
    ${values.map(v=>Array.isArray(v)?`<option value="${e(v[0])}">${e(v[1])}</option>`:`<option value="${v}">${h(v)}</option>`).join('')}</select></label>`;
  const field=(key,type)=>`<label>${h(key)}<input name="${key}" type="${type}" ${type==='number'?'min="0" step="0.01"':''}></label>`;
  open(t('search'),`<form id="finder">
    <input type="search" name="query" aria-label="${h('search')}" placeholder="${h('searchHint')}" autocomplete="off">
    <div class="form-grid">${select('scope','searchScope',[['year',state.year],'all'],false)}
    ${select('section','category',['vacations','events','exclusions','holidays','schoolHolidays',...Object.keys(state.religious??{})])}</div>
    <details><summary>${h('advanced')}</summary><div class="form-grid">
    ${field('from','date')}${field('to','date')}
    ${select('person','members',state.family.map(m=>[m.id,m.name]))}${select('kind','type',leaveTypes)}
    ${select('status','approval',['requested','approved','rejected'])}${select('order','sortBy',['earliest','latest','cost'],false)}
    ${field('min','number')}${field('max','number')}</div></details>
    <div class="finder-count"><output aria-live="polite"></output><button type="reset" class="secondary">${h('resetFilters')}</button></div>
    </form><div id="matches"></div>`);
  const form=document.querySelector('#finder'),results=document.querySelector('#matches');
  let rows=[];
  function refresh(){
    const filters=Object.fromEntries(new FormData(form));
    const invalid=filters.from&&filters.to&&filters.from>filters.to||filters.min&&filters.max&&Number(filters.min)>Number(filters.max);
    rows=invalid?[]:searchRows(state,filters,t);
    form.querySelector('output').textContent=invalid?t('badRange'):t('matches',{n:rows.length});
    let page=0;
    const show=()=>{
      const offset=page*60;
      results.innerHTML=rows.slice(offset,offset+60).map(({title,start,end,section,item,amount},i)=>`<button type="button" data-result="${i+offset}">
      ${icon(item.id?'list':'calendar')}<span><strong>${e(title)}</strong>
      <small>${e(start)}${start===end?'':' – '+e(end)} · ${h(item.type??section)}${item.travel?.destination?' · '+e(item.travel.destination):''}${amount?' · '+money(amount):''}</small></span>${icon('arrow')}</button>`).join('');
      if(rows.length>60)results.insertAdjacentHTML('beforeend',`<div class="quickline"><button type="button" data-page="-1" ${page?'':'disabled'}>←</button>${page+1} / ${Math.ceil(rows.length/60)}<button type="button" data-page="1" ${offset+60>=rows.length?'disabled':''}>→</button></div>`);
      results.scrollTop=0;
    };
    results.onpage=delta=>{page+=delta;show();};show();
  }
  form.oninput=refresh;
  form.onreset=()=>queueMicrotask(refresh);
  form.onsubmit=event=>{event.preventDefault();results.querySelector('button')?.click();};
  results.onclick=event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.dataset.page)return results.onpage(Number(button.dataset.page));
    const {section,item,start}=rows[Number(button.dataset.result)];
    if(item.id){
      const original=state[section].find(v=>v.id===item.id);
      if(original)edit(section,original,item.id);
    }else details(start<state.year+'-01-01'?state.year+'-01-01':start);
  };
  refresh();
}

export function mobileNav(){
  const tabs=[['planning','calendar','calendar'],['overview','grid','summaryTab'],['search','search','search'],['travel','pin','travel'],['agenda','list','agendaTab']];
  return tabs.map(([id,glyph,label])=>{
    const content=icon(glyph)+h(label);
    return id==='search'?`<button type="button" data-action="search">${content}</button>`:`<a href="#${id}">${content}</a>`;
  }).join('');
}
