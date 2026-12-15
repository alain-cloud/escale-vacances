import {bounds,days,includes,weekend} from './dates.js';
import {summary} from './annual.js';

import {works} from './rhythm.js';
export function analyze(plan) {
  const {year,family,exclusions,schoolPending}=plan;
  const stats=summary(plan);
  const known=plan.schoolHolidays.length>0;
  // The national feed may return just one of the two school years.
  const halves=plan.schoolHolidays.filter(p=>p.end>=year+'-01-01'&&p.start<=year+'-12-31');
  const firstHalf=halves.some(p=>p.start<year+'-07-01');
  const secondHalf=halves.some(p=>p.end>=year+'-09-01');
  const checkHalves=['online','cache'].includes(plan.sources?.schoolHolidays);
  const parents=stats.parents.map(p=>{
    const member=family.find(m=>m.id===p.id);
    return {...p,usedCP:(member.cp??25)-p.cp,usedRTT:(member.rtt??10)-p.rtt};
  });
  const monthly=stats.monthly.map(m=>({...m,charged:0,opportunities:0,free:0}));
  const dates=[...days(year+'-01-01',year+'-12-31')].map(date=>{
    const work=stats.work.has(date);
    const blocked=exclusions.some(item=>includes(item,date));
    const need=work?parents.filter(p=>works(p,date)&&!p.off.has(date)):[];
    const free=!blocked&&(!work||parents.length>0&&!need.length);
    const possible=!blocked&&need.length>0&&need.every(p=>p.cp>=1||p.rtt>=1);
    const uncertain=!known||(schoolPending&&includes(schoolPending,date))||
      (checkHalves&&((!firstHalf&&date<year+'-09-01')||(!secondHalf&&date>=year+'-07-01')));
    const school=halves.some(item=>includes(item,date))?true:uncertain?null:false;
    const month=monthly[Number(date.slice(5,7))-1];
    month.charged+=parents.filter(p=>p.off.has(date)).length;
    month.free+=Number(free);
    return {date,work,blocked,free,possible,school,need:need.map(p=>p.name),score:0};
  });
  // Each candidate is independent. A run ends at either a blackout or a year boundary.
  let run=0,longest=0;
  for(const [i,d] of dates.entries()){
    run=d.free?run+1:0;
    longest=Math.max(longest,run);
    if(!d.possible)continue;
    let left=i,right=i;
    while(dates[left-1]?.free)left--;
    while(dates[right+1]?.free)right++;
    d.start=dates[left].date;
    d.end=dates[right].date;
    d.score=right-left+1;
    if(d.score>=3)monthly[Number(d.date.slice(5,7))-1].opportunities++;
  }
  const total=key=>monthly.reduce((sum,m)=>sum+m[key],0);
  const cap=plan.annual?.[year]?.cap;
  const trips=stats.entries.filter(v=>v.type==='trip'&&includes(bounds(year),v.start));
  const complete=known&&!schoolPending&&(!checkHalves||firstHalf&&secondHalf);
  return {year,dates,monthly,parents,complete,sources:plan.sources,
    values:{
      working:stats.work.size,weekdayHolidays:dates.filter(d=>!d.work&&!weekend(d.date)).length,
      charged:total('charged'),free:total('free'),longest,opportunities:total('opportunities'),
      schoolWork:complete?stats.school.length:null,uncovered:complete?stats.gaps.length:null,
      coverage:complete&&stats.school.length?100*(1-stats.gaps.length/stats.school.length):null,
      efficiency:stats.efficiency,tripsCount:trips.length,planned:stats.planned,actual:stats.actual,
      forecast:stats.forecast,availableBudget:cap==null?null:cap-stats.forecast
    }};
}
