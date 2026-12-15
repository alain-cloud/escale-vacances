import {add, bounds, days, includes, overlaps, weekend} from './dates.js';
import {works,atHome} from './rhythm.js';
export const leaveTypes = ['cp','rtt','remote','trip','activity'];
/** Return working days, excluding weekends and public holidays. */
export function workingDays(range, holidays) {
  const closed = new Set(holidays.map(item => item.date));
  return [...days(range.start,range.end)].filter(date => !weekend(date) && !closed.has(date));
}
/** Count distinct leave days per member and bucket in the active year. */
export function leaveDates(state, id, type) {
  const year = bounds(state.year);
  const selected = state.vacations.filter(item => item.status!=='rejected' && item.members.includes(id) && overlaps(item,year));
  const member=state.family.find(p=>p.id===id);
  const charged = item => workingDays({start:item.start > year.start ? item.start : year.start,end:item.end < year.end ? item.end : year.end},state.holidays).filter(d=>works(member,d));
  const rtt = new Set(selected.filter(item => item.type === 'rtt').flatMap(charged));
  if (type === 'rtt') return [...rtt].sort();
  return [...new Set(selected.filter(item => ['cp','trip'].includes(item.type)).flatMap(charged))].filter(date => !rtt.has(date)).sort();
}
/** Rank continuous breaks by duration per new leave day needed by both parents. */
export function optimize(state) {
  const year = bounds(state.year);
  const work = new Set(workingDays(year,state.holidays));
  const parents = state.family.filter(member => member.role === 'parent');
  if (!parents.length) return [];
  const existing = parents.map(parent => {
    const cp = leaveDates(state,parent.id,'cp'), rtt = leaveDates(state,parent.id,'rtt');
    return {member:parent,days:new Set([...cp,...rtt]), available:{cp:Math.max(0,(parent.cp ?? 25)-cp.length),rtt:Math.max(0,(parent.rtt ?? 10)-rtt.length)}};
  });
  const blocked = new Set([...days(year.start,year.end)].filter(date => state.exclusions.some(item => includes(item,date))));
  const options = [];
  for (const start of days(year.start,year.end)) {
    if ((start !== year.start && !work.has(add(start,-1)) && !blocked.has(add(start,-1))) || blocked.has(start)) continue;
    for (let duration = 1; duration <= 16; duration++) {
      const end = add(start,duration-1);
      if (end > year.end || blocked.has(end)) break;
      if (duration < 4 || (end !== year.end && !work.has(add(end,1)) && !blocked.has(add(end,1)))) continue;
      const requested = [...days(start,end)].filter(date => work.has(date));
      const costs = existing.map(parent => requested.filter(date => works(parent.member,date) && !parent.days.has(date)).length);
      const cost = Math.max(...costs);
      const type = ['cp','rtt'].find(bucket => costs.every((count,index) => count <= existing[index].available[bucket]));
      if (!cost || cost > 5 || !type) continue;
      const school = requested.every(date => state.schoolHolidays.some(item => includes(item,date)));
      const holiday = state.holidays.find(item => includes({start,end},item.date) && !weekend(item.date));
      if (!school && !holiday) continue;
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
    ? workingDays(item,state.holidays).filter(date => !state.schoolHolidays.some(period => includes(period,date))) : [];
  const uncertain = schoolDays.filter(date=>state.schoolPending && includes(state.schoolPending,date));
  const missed = schoolDays.filter(date=>!uncertain.includes(date));
  const away=state.family.filter(p=>p.role==='child'&&p.custody&&item.members.includes(p.id)&&
    [...days(item.start,item.end)].some(date=>!atHome(p,date))).map(p=>p.name);
  return {away,exclusion,missed,uncertain,events:item.type === 'trip' ? occurrences(state.events,item) : []};
}
