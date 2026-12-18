import {remote,offline} from '../modules/network39.js';
import {native} from '../modules/mobile.js';
import {e,h,t,range,icon} from '../ui.js?v=31';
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
      <div class="trip-tools">
      ${trip.destination?`<button class="secondary" data-action="atlas" data-id="${e(v.id)}">${icon('pin')}${h('atlas')}</button>`:''}
      <button class="secondary" data-action="journal" data-id="${e(v.id)}">${icon('download')}${h(native?'mobileJournal':'journal')}</button>
      ${readonly?'':`<button class="secondary" data-edit="vacations" data-id="${e(v.id)}">${h('edit')}</button>`}</div>${trip.destination?`<small>${h('atlasPrivacy')}</small>`:''}</article>`;
    }).join('')}</div>`;
}

export function journal(v,state){
  const trip=v.travel??{};
  const people=state.family.filter(p=>v.members.includes(p.id)).map(p=>p.name);
  return `<header><strong>ESCALE ⛵ · ${h(native?'mobileJournal':'journal')}</strong><h1>${e(v.title)}</h1>
    <p>${e(trip.destination)} · ${e(range(v,state))}</p><p>${e(people.join(' · '))}</p></header>
    ${groups.map(key=>trip[key]?.length?`<h2>${h(key)}</h2>${trip[key].map(r=>
      `<p><b>${key==='packing'?(r.done?'☑':'☐'):e(r.when+' '+r.hour)}</b> ${e(r.description)} ${e(r.reference)}</p>`).join('')}`:'').join('')}
    ${state.kit?.journals.filter(j=>j.id===v.id).map(j=>j.photos.map(src=>`<img width="260" alt="${e(v.title)}" src="${e(src)}">`).join('')+[...j.days,...j.tasks].map(x=>`<p>${x.done?'☑':'☐'} ${e(x.date)} ${e(x.name??x.label)}</p>`).join('')).join('')??''}
    ${v.notes?`<h2>${h('notes')}</h2><p>${e(v.notes)}</p>`:''}`;
}

async function query(url,params){
  const response=await remote(url+'?'+new URLSearchParams(params),{signal:AbortSignal.timeout(10000),referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error(response.status);
  return response.json();
}

export async function atlas(destination,open,title,onWeather){
  open(title,`<div id="atlas"><p>${h('loading')}</p></div>`);
  const root=document.querySelector('#atlas');
  const credit='<small><a target="_blank" rel="noopener noreferrer" href="https://open-meteo.com/">Open-Meteo</a> · GeoNames · © OpenStreetMap</small>';
  try{
    const {results}=await query('https://geocoding-api.open-meteo.com/v1/search',{name:destination,count:6,language:document.documentElement.lang});
    const places=results?.filter(p=>Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));
    if(!places?.length){root.innerHTML=h('placeMissing')+credit;return;}
    root.innerHTML=`<label>${h('destination')}<select>${places.map((p,i)=>`<option value="${i}">${e([p.name,p.admin1,p.country].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>
      <div class="map-frame"></div><h3>${h('forecastWeek')}</h3><div role="status"></div>${credit}`;
    const choice=root.querySelector('select');
    choice.onchange=async()=>{
      if(offline()||!root.isConnected)return;
      const {latitude,longitude}=places[choice.value];
      const bbox=[longitude-.12,latitude-.08,longitude+.12,latitude+.08].join(',');
      root.querySelector('.map-frame').innerHTML=`<iframe title="${h('map')}" loading="lazy" referrerpolicy="no-referrer" src="https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&amp;layer=mapnik&amp;marker=${latitude},${longitude}"></iframe>`;
      const status=document.createElement('div');
      root.querySelector('[role=status]').replaceChildren(status);
      status.textContent=h('loading');
      try{
        const {daily:d}=await query('https://api.open-meteo.com/v1/forecast',{latitude,longitude,timezone:'auto',forecast_days:7,daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max'});
        const sky=document.querySelector('#intro .sky');
        const high=d.temperature_2m_max[0];
        if(status.isConnected&&Number.isFinite(high))onWeather?.({place:places[choice.value].name,day:d.time[0],temp:Math.round(high)});
        if(sky&&status.isConnected&&sky.dataset.place===destination&&Number.isFinite(high)){
          sky.textContent=t('atlas')+' · '+d.time[0]+' ↑ '+Math.round(high)+'°C ↗';
        }
        status.innerHTML=d.time.map((day,i)=>{
          const temp=n=>Number.isFinite(n)?Math.round(n)+'°C':'—';
          const rain=d.precipitation_probability_max[i];
          return `<div class="weather-day"><b>${e(new Intl.DateTimeFormat(document.documentElement.lang,{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day)))}</b>
            <span>${temp(d.temperature_2m_min[i])} / ${temp(d.temperature_2m_max[i])}</span><span title="${h('rain')}">☂ ${Number.isFinite(rain)?rain+'%':'—'}</span></div>`;
        }).join('');
      }catch{status.textContent=h('weatherError');}
    };
    choice.onchange();
  }catch{root.innerHTML=h('weatherError')+credit;}
}
