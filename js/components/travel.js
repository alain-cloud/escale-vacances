import {e,h,range,icon} from '../ui.js?v=13';
import {bounds,overlaps} from '../modules/dates.js';

const groups=['stops','bookings','packing'];
export function travelRow(group,row={}){
  const field=(key,type='text',required=false)=>`<label><span>${h(key)}</span><input type="${type}" name="${key}" value="${e(row[key])}" maxlength="180" ${required?'required':''}></label>`;
  return `<div class="travel-row" data-group="${group}">
    ${group==='packing'?`<label class="inline"><input name="done" type="checkbox" ${row.done?'checked':''}>${h('packed')}</label>`:field('when','date',true)+field('hour','time')}
    ${field('description','text',true)}${group==='bookings'?field('reference'):''}
    <button type="button" class="secondary" data-remove-row>${h('delete')}</button></div>`;
}
export function travelForm(v){
  const trip=v.travel??{};
  return `<details class="travel-editor" ${v.type==='trip'||v.travel?'open':''}><summary>${h('travel')}</summary>
    <label><span>${h('destination')}</span><input name="destination" maxlength="180" value="${e(trip.destination)}"></label>
    ${groups.map(group=>`<fieldset><legend>${h(group)}</legend>${(trip[group]??[]).map(r=>travelRow(group,r)).join('')}
    <button type="button" class="secondary" data-add-row="${group}">${icon('plus')}${h('add')}</button></fieldset>`).join('')}</details>`;
}
export function readTravel(form){
  const trip={destination:form.elements.destination.value.trim()};
  for(const key of groups){
    trip[key]=[...form.querySelectorAll('[data-group="'+key+'"]')].map(row=>
      Object.fromEntries([...row.querySelectorAll('input')].map(input=>[input.name,input.type==='checkbox'?input.checked:input.value.trim()])));
    if(key!=='packing')trip[key].sort((a,b)=>(a.when+a.hour).localeCompare(b.when+b.hour));
  }
  return trip.destination||groups.some(k=>trip[k].length)?trip:undefined;
}
export function travelBoard(state,readonly){
  const trips=state.vacations.filter(v=>(v.travel||v.type==='trip')&&v.status!=='rejected'&&overlaps(v,bounds(state.year))).sort((a,b)=>a.start.localeCompare(b.start));
  return `<div class="section-head"><div><h2>${icon('compass')} ${h('travel')}</h2><p>${h('travelHelp')}</p></div>
    ${readonly?'':`<button class="primary" data-action="new-trip">${icon('plus')}${h('newTrip')}</button>`}</div>
    <div class="trip-grid">${trips.map(v=>{
      const trip=v.travel??{};
      const packing=trip.packing??[];
      return `<article><small>${e(range(v,state))}</small><h3>${e(trip.destination||v.title)}</h3>
      ${trip.destination?`<p>${e(v.title)} · <a target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(trip.destination)}">${h('map')}</a></p>`:''}
      ${groups.slice(0,2).map(k=>trip[k]?.length?`<h4>${h(k)}</h4>${trip[k].map(r=>`<p><b>${e(r.when)} ${e(r.hour)}</b> · ${e(r.description)} ${e(r.reference)}</p>`).join('')}`:'').join('')}
      ${packing.length?`<h4>${h('packing')} · ${packing.filter(r=>r.done).length}/${packing.length}</h4>
        ${packing.map((r,i)=>`<label class="inline"><input type="checkbox" data-pack="${i}" data-trip="${e(v.id)}" ${r.done?'checked':''} ${readonly?'disabled':''}>${e(r.description)}</label>`).join('')}`:''}
      ${readonly?'':`<button class="secondary" data-edit="vacations" data-id="${e(v.id)}">${h('edit')}</button>`}</article>`;
    }).join('')}</div>`;
}
