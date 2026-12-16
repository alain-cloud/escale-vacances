import {add, bounds, days, includes, overlaps, weekend} from './dates.js';
import {onDuty,atHome,workSet,onBreak} from './rhythm.js';
import {account,canUse,spend,units} from './allowance.js';
export const leaveTypes = ['cp','rtt','remote','trip','activity'];
/** Return working days, excluding weekends and public holidays. */
export function workingDays(range, holidays) {
  const closed = new Set(holidays.map(item => item.date));
  return [...days(range.start,range.end)].filter(date => !weekend(date) && !closed.has(date));
}
/** Count distinct leave days per member and bucket in the active year. */
export function leaveDates(state, id, type) {
  const member=state.family.find(p=>p.id===id);
  return member?[...account(state,member).mask[type].keys()].sort():[];
}
/** Rank continuous breaks by duration per new leave day needed by both parents. */
export function optimize(state) {
  const year = bounds(state.year);
  const work = workSet(state);
  const parents = state.family.filter(member => member.role === 'parent');
  if (!parents.length) return [];
  const existing=parents.map(member=>({member,...account(state,member)}));
  const blocked = new Set([...days(year.start,year.end)].filter(date => state.exclusions.some(item => includes(item,date))||state.family.some(p=>p.role==='child'&&!atHome(p,date))));
  const options = [];
  const dates=[...days(year.start,year.end)];
  const openSchool=new Set(dates.filter(d=>state.schoolHolidays.some(v=>includes(v,d))));
  const workingHolidays=state.holidays.filter(h=>!weekend(h.date));
  for (const [i,start] of dates.entries()) {
    if ((start !== year.start && !work.has(dates[i-1]) && !blocked.has(dates[i-1])) || blocked.has(start)) continue;
    const requested=[];
    for (let duration = 1; duration <= 16 && i+duration<=dates.length; duration++) {
      const end = dates[i+duration-1];
      if (end > year.end || blocked.has(end)) break;
      if(work.has(end))requested.push(end);
      if (duration < 4 || (end !== year.end && !work.has(dates[i+duration]) && !blocked.has(dates[i+duration]))) continue;
      const school = requested.every(date => openSchool.has(date));
      const holiday = workingHolidays.find(item => includes({start,end},item.date));
      if (!school && !holiday) continue;
      const needed=existing.map(p=>requested.filter(d=>onDuty(state,p.member,d)&&!p.off.has(d)));
      const costs=needed.map((dates,i)=>dates.reduce((s,d)=>s+1-units(existing[i].busy.get(d)),0));
      const cost = Math.max(...costs);
      if(!cost||cost>5)continue;
      const type = ['cp','rtt'].find(bucket => existing.every((p,i)=>{
        const copy={...p,credit:[...p.credit]};
        return needed[i].every(d=>{
          const amount=1-units(p.busy.get(d));
          if(!canUse(copy,bucket,d,amount))return false;
          spend(copy,bucket,d,amount);return true;
        });
      }));
      if (!cost || cost > 5 || !type) continue;
      options.push({start,end,cost,costs,type,duration,school,holiday,score:duration/cost});
    }
  }
  const ranked = options.sort((a,b) => b.score-a.score || Number(b.school)-Number(a.school) || b.duration-a.duration || a.start.localeCompare(b.start));
  return ranked.reduce((result,item) => result.some(other => overlaps(other,item)) ? result : [...result,item], []).slice(0,12);
}
/** Return event occurrences intersecting a date range. */
export function occurrences(events, range) {
  return events.flatMap(item => {
    if (!item.repeat || item.repeat === 'none') return overlaps(item,range) ? [item] : [];
    const output = [];
    const duration = Math.round((Date.parse(item.end)-Date.parse(item.start))/86400000);
    if (item.repeat === 'weekly') {
      const first = Math.max(0,Math.ceil((Date.parse(range.start)-Date.parse(item.end))/604800000));
      for (let index = first; ; index++) {
        const start = add(item.start,index*7);
        if (start > range.end) break;
        output.push({...item,start,end:add(start,duration)});
      }
    } else {
      for (let year = Math.max(+item.start.slice(0,4),+range.start.slice(0,4)-Math.ceil(duration/365)); year <= +range.end.slice(0,4); year++) {
        const start = year+item.start.slice(4);
        if (add(start,0) !== start) continue;
        const occurrence = {...item,start,end:add(start,duration)};
        if (overlaps(occurrence,range)) output.push(occurrence);
      }
    }
    return output;
  });
}
/** Identify work exclusions, possible missed classes, and events during trips. */
export function conflicts(item,state) {
  const exclusion = state.exclusions.filter(other => overlaps(item,other));
  const schoolDays = item.type !== 'remote' && state.family.some(member => member.schooled !== false && member.role === 'child' && item.members.includes(member.id))
    ? workingDays(item,state.holidays).filter(date => state.family.some(p=>p.role==='child'&&p.schooled!==false&&item.members.includes(p.id)&&!onBreak(state,p,date))) : [];
  const uncertain = schoolDays.filter(date=>state.schoolPending && includes(state.schoolPending,date));
  const missed = schoolDays.filter(date=>!uncertain.includes(date));
  const away=state.family.filter(p=>p.role==='child'&&(p.custody||p.custodyCycle)&&item.members.includes(p.id)&&
    [...days(item.start,item.end)].some(date=>!atHome(p,date))).map(p=>p.name);
  return {away,exclusion,missed,uncertain,events:item.type === 'trip' ? occurrences(state.events,item) : []};
}
