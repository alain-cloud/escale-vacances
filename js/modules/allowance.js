import {days,bounds,overlaps,add} from './dates.js';
import {works,atHome} from './rhythm.js';

const slots={am:1,pm:2,full:3};
export const units=mask=>mask===3 ? 1 : mask ? 0.5 : 0;
export const slot=v=>slots[v.slot]??3;
export const round=n=>Math.round(n*100)/100;
export const withSlot=v=>v.slot==='am'||v.slot==='pm'?v.title+' ('+v.slot.toUpperCase()+')':v.title;
export const month=d=>Number(d.slice(5,7));

// Resolve overlap per half-day. RTT has priority only in the same slot.
export function account(state,member){
  const year=bounds(state.year),closed=new Set(state.holidays.map(h=>h.date));
  const mask={cp:new Map(),rtt:new Map()};
  for(const v of state.vacations){
    if(v.status==='rejected'||!['trip','cp','rtt'].includes(v.type)||!v.members.includes(member.id)||!overlaps(v,year))continue;
    const bucket=v.type==='rtt'?mask.rtt:mask.cp;
    for(const d of days(v.start<year.start?year.start:v.start,v.end>year.end?year.end:v.end)){
      if(works(member,d)&&!closed.has(d))bucket.set(d,(bucket.get(d)??0)|slot(v));
    }
  }
  const off=new Set(),busy=new Map();
  for(const d of new Set([...mask.cp.keys(),...mask.rtt.keys()])){
    const r=mask.rtt.get(d)??0,c=(mask.cp.get(d)??0)&~r;
    if(c)mask.cp.set(d,c);else mask.cp.delete(d);
    busy.set(d,r|c);if((r|c)===3)off.add(d);
  }
  const sum=b=>[...b.values()].reduce((s,m)=>s+units(m),0);
  const usedCP=sum(mask.cp),usedRTT=sum(mask.rtt);
  const carry=member.carry?.[state.year]??0;
  const expiry=member.expiry?.[state.year]??year.end;
  const earned=m=>round(carry+Math.min(member.cp??25,member.accrual==null?Infinity:member.accrual*m));
  const credit=Array.from({length:12},(_,i)=>round(earned(i+1)-[...mask.cp].reduce((n,[d,m])=>n+(month(d)<=i+1?units(m):0),0)));
  const late=[...mask.rtt.keys()].some(d=>d>expiry);
  return {mask,busy,off,usedCP,usedRTT,credit,expiry,late,cp:credit[11],rtt:round((member.rtt??10)-usedRTT)};
}

// Reserve enough credit for later bookings, including out-of-order simulations.
export function canUse(p,type,d,amount=1){
  if(type==='rtt')return d<=p.expiry&&p.rtt>=amount;
  return p.credit.slice(month(d)-1).every(n=>n>=amount);
}
export function spend(p,type,d,amount=1){
  p[type]=round(p[type]-amount);
  if(type==='cp')for(let i=month(d)-1;i<12;i++)p.credit[i]=round(p.credit[i]-amount);
}

export function clashes(state,v){
  const conflicts=state.vacations.filter(other=>other.id!==v.id&&other.status!=='rejected'&&overlaps(v,other)&&
    (slot(v)&slot(other))&&other.members.some(id=>v.members.includes(id)));
  const away=state.family.filter(p=>p.role==='child'&&p.custody&&v.members.includes(p.id)&&
    [...days(v.start,v.end)].some(d=>!atHome(p,d)));
  return [...conflicts,...state.exclusions.filter(x=>overlaps(x,v)),...away];
}
export function alternative(state,v){
  for(let n=1;n<=366;n++){
    const start=add(v.start,n),end=add(v.end,n);
    if(end>bounds(state.year).end)break;
    if(!clashes(state,{...v,start,end}).length)return start;
  }
}
