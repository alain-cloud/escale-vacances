import {add,bounds,overlaps} from './dates.js';
import {occurrences} from './optimizer.js';

const normalize=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export function searchRows(state,filters={},translate=k=>k) {
  const year=bounds(state.year);
  const scope=filters.scope==='all'?{start:'0000-01-01',end:'9999-12-31'}:year;
  const period={start:filters.from||scope.start,end:filters.to||scope.end};
  const terms=normalize(filters.query??'').trim().split(/\s+/);
  const names=new Map(state.family.map(p=>[p.id,p.name]));
  const months=Array.from({length:12},(_,i)=>new Date(2024,i,1).toLocaleDateString(globalThis.document?.documentElement.lang??'fr',{month:'long'}));
  const rows=[];
  function append(section,item){
    const start=item.date??item.start,end=item.date??item.end;
    if(!overlaps({start,end},period)||!overlaps({start,end},scope))return;
    if(filters.section&&section!==filters.section)return;
    if(filters.person&&!item.members?.includes(filters.person))return;
    if(filters.kind&&item.type!==filters.kind)return;
    if(filters.status&&(section!=='vacations'||(item.status??'approved')!==filters.status))return;
    const trip=item.travel;
    const amount=item.actual??(item.members?Object.values(item.budget??{}).reduce((a,b)=>a+b,0):item.budget??0);
    if((filters.min&&amount<Number(filters.min))||(filters.max&&amount>Number(filters.max)))return;
    const title=item.title??item.name;
    const text=normalize([title,item.notes,start,end,translate(section),item.type&&translate(item.type),
      trip?.destination,...item.members?.map(id=>names.get(id))??[],months[Number(start.slice(5,7))-1],item.status&&translate(item.status),
      ...(trip?.stops??[]).map(r=>r.description),...(trip?.bookings??[]).flatMap(r=>[r.description,r.reference]),
      ...(trip?.packing??[]).map(r=>r.description)].join(' '));
    if(terms.every(word=>text.includes(word)))rows.push({section,item,title,start,end,amount});
  }
  for(const section of ['vacations','exclusions','holidays','schoolHolidays'])
    state[section].forEach(item=>append(section,item));
  // Expand recurring events only over bounded intervals.
  const expand=filters.scope!=='all'||(filters.from&&filters.to&&Date.parse(period.end)-Date.parse(period.start)<=366*86400000);
  const events=expand?occurrences(state.events,filters.scope==='all'?period:year):state.events;
  events.forEach(item=>append('events',item));
  for(const [section,{rows:dates}] of Object.entries(state.religious??{}))
    dates.forEach(row=>append(section,{date:row.date,name:translate(row.key)}));
  return rows.sort((a,b)=>filters.order==='cost'?b.amount-a.amount:filters.order==='latest'?b.start.localeCompare(a.start):a.start.localeCompare(b.start));
}

// Preserve the grabbed date's offset within a multi-day trip. Payment deadlines stay fixed.
export function reschedule(item,source,target){
  const shift=(Date.parse(target)-Date.parse(source))/86400000;
  const next=structuredClone(item);
  next.start=add(item.start,shift);
  next.end=add(item.end,shift);
  if(next.travel)for(const row of [...next.travel.stops,...next.travel.bookings])row.when=add(row.when,shift);
  return next;
}
