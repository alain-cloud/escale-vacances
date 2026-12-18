import {weekday,includes,valid,days,bounds,weekend} from './dates.js';

function cycle(pattern,anchor,date){
  const n=(Date.parse(date)-Date.parse(anchor))/86400000;
  return pattern[((n%pattern.length)+pattern.length)%pattern.length];
}
export function shift(p,d){
  if(p?.rotation)return cycle(p.rotation,p.anchor,d);
  return (p?.workdays??[1,2,3,4,5]).includes(weekday(d))?'D':'-';
}
export const works=(p,d)=>shift(p,d)!=='-';
export function atHome(child,date){
  if(child.custodyCycle)return cycle(child.custodyCycle,child.anchor,date)==='1';
  if(!child.custody)return true;
  return cycle('11111110000000',child.custody,date)==='1';
}
export function onDuty(state,p,d){
  return works(p,d)&&!(p.country?p.closed?.includes(d):state.holidays.some(h=>h.date===d));
}
export function workSet(state){
  const parents=state.family.filter(p=>p.role==='parent');
  const {start,end}=bounds(state.year);
  return new Set([...days(start,end)].filter(d=>parents.some(p=>onDuty(state,p,d))||
    (!weekend(d)&&!state.holidays.some(h=>h.date===d))));
}
export function breaks(state,p){
  if(!p?.schoolZone)return state.schoolHolidays;
  return p.schoolZone==='custom'?p.periods??[]:state.zones?.[p.schoolZone]??[];
}
export const onBreak=(state,p,d)=>breaks(state,p).some(row=>includes(row,d))||
  !!state.smart36?.activities?.some(x=>x.kind==='closure'&&(!x.member||x.member===p?.id)&&includes(x,d));
export function provider(state,d){
  return (state.helpers??[]).filter(p=>d>=p.start&&d<=p.end&&p.week.includes(weekday(d))).sort((a,b)=>a.price-b.price)[0];
}
export function validRhythm(p){
  return [p.rotation,p.custodyCycle,p.schoolZone].every(x=>x===undefined||typeof x==='string')&&
    (!p.rotation||(/^[DN-]{1,56}$/.test(p.rotation)&&valid(p.anchor)))&&
    (!p.custodyCycle||(/^[01]{1,56}$/.test(p.custodyCycle)&&valid(p.anchor)))&&
    (!p.schoolZone||['A','B','C','custom'].includes(p.schoolZone))&&
    (p.country===undefined||typeof p.country==='string')&&
    (p.closed===undefined||Array.isArray(p.closed)&&p.closed.every(valid))&&
    (p.periods===undefined||Array.isArray(p.periods)&&p.periods.every(r=>r&&valid(r.start)&&valid(r.end)&&r.start<=r.end));
}
export const validHelper=p=>p&&typeof p.name==='string'&&p.name.trim()&&['relative','center'].includes(p.kind)&&
  valid(p.start)&&valid(p.end)&&p.start<=p.end&&Number.isFinite(p.price)&&p.price>=0&&Array.isArray(p.week)&&p.week.length&&p.week.every(n=>Number.isInteger(n)&&n>=0&&n<=6);
