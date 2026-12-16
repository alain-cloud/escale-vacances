import {add,bounds,days,includes,overlaps,today} from './dates.js';
import {account,canUse,spend,units,slot} from './allowance.js';


import {onDuty,atHome,workSet,onBreak,provider} from './rhythm.js';
export const activeLeave = v => v.status !== 'rejected' && ['cp','rtt','trip'].includes(v.type);
export const planned = v => Object.values(v.budget ?? {}).reduce((a,b)=>a+b,0);
const sum = values => values.reduce((a,b)=>a+b,0);
const has = (rows,date) => rows.some(row=>includes(row,date));

export function summary(state) {
  const year=bounds(state.year);
  const entries=state.vacations.filter(v=>v.status!=='rejected' && overlaps(v,year));
  const monthly=Array.from({length:12},()=>({planned:0,actual:0,forecast:0}));
  for (const v of entries.filter(v=>includes(year,v.start))) {
    const m=monthly[Number(v.start.slice(5,7))-1];
    m.planned+=planned(v);
    m.actual+=v.actual??0;
    m.forecast+=v.actual??planned(v);
  }
  const parents=state.family.filter(p=>p.role==='parent').map(p=>{
    return {...p,...account(state,p)};
  });
  const work=workSet(state);
  const children=state.family.filter(p=>p.role==='child' && p.schooled!==false);
  const school=[...work].filter(d=>children.length?children.some(c=>atHome(c,d)&&onBreak(state,c,d)):has(state.schoolHolidays,d));
  const gaps=school.filter(d=>!provider(state,d)&&parents.reduce((mask,p)=>mask|(!onDuty(state,p,d)?3:p.busy.get(d)??0),0)!==3);
  const leave=entries.filter(activeLeave).filter(v=>parents.some(p=>v.members.includes(p.id)));
  const duration=sum([...days(year.start,year.end)].map(d=>units(leave.reduce((m,v)=>includes(v,d)?m|slot(v):m,0))));
  const charged=sum([...work].map(d=>units(parents.reduce((m,p)=>m|(p.busy.get(d)??0),0))));
  return {entries,monthly,parents,work,school,gaps,efficiency:charged?duration/charged:null,
    planned:sum(monthly.map(m=>m.planned)),actual:sum(monthly.map(m=>m.actual)),forecast:sum(monthly.map(m=>m.forecast))};
}

// Generate candidate windows once. New breaks never overlap an existing commitment.
export function scenarios(state,config,now=today()) {
  const stats=summary(state), year=bounds(state.year);
  const {work,parents}=stats;
  const first=now>year.start?now:year.start;
  const gaps=stats.gaps.filter(d=>d>=first);
  const school=new Set(stats.school);
  const blocked=new Set([...days(first,year.end)].filter(d=>has(state.exclusions,d)||has(stats.entries,d)));
  const away=new Set([...days(first,year.end)].filter(d=>state.family.some(p=>p.role==='child'&&!atHome(p,d))));
  const windows=[];
  for (const start of days(first,year.end)) {
    if (blocked.has(start)) continue;
    const dates=[];
    for (let n=1;n<=16;n++) {
      const end=add(start,n-1);
      if (end>year.end || blocked.has(end)||away.has(end)) break;
      if (work.has(end)) dates.push(end);
      if (!dates.length || n<3) continue;
      const summer=n===14 && start>=state.year+'-07-01' && end<=state.year+'-08-31';
      if (!summer && (dates.length>5 || n===dates.length ||
        (start>first && !work.has(add(start,-1)) && !blocked.has(add(start,-1))) ||
        (end<year.end && !work.has(add(end,1)) && !blocked.has(add(end,1))))) continue;
      const covered=dates.filter(d=>school.has(d)).length;
      windows.push({start,end,n,dates:[...dates],summer,covered});
    }
  }
  const existingSummer=[...days(state.year+'-07-01',state.year+'-08-18')].some(start=>
    [...days(start,add(start,13))].every(d=>!work.has(d)||parents.every(p=>!onDuty(state,p,d)||p.off.has(d))));
  function build(strategy,i,ranking=i) {
    const people=parents.map(p=>({...p,credit:[...p.credit],used:0}));
    const available=p=>Math.min(Math.floor(p.cp)+Math.floor(p.rtt)-config.reserve,(config.maxDays??Infinity)-p.used);
    const fraction=[1,.8,.55][i];
    let limit=Infinity,spending=Infinity;
    const breaks=[],rows=[],missing=new Set(gaps);
    let cost=0, duration=0;
    const result=error=>({strategy,error,rows,breaks,people:people.map((p,j)=>({...p,
      usedCP:parents[j].cp-p.cp,usedRTT:parents[j].rtt-p.rtt})),cost,duration,gaps:[...missing]});
    if (!people.length) return result('emptyParents');
    if (people.some(p=>p.late||p.credit.some(n=>n<0)||p.cp<0||p.rtt<0||available(p)<0)) return result('noReserve');
    if (config.cap!=null && Math.round(stats.forecast*100)>Math.round(config.cap*100)) return result('overCap');
    if (config.care && (!school.size || state.schoolPending)) return result('incomplete');
    const score=w=>[w.n+2*w.n/w.dates.length,w.n/w.dates.length+w.n/6,w.n/w.dates.length][ranking]
      +(config.priority?10*w.covered/w.dates.length:0);
    const sorted=windows.map(w=>({...w,score:score(w)})).sort((a,b)=>b.score-a.score||a.start.localeCompare(b.start));
    function charge(p,d) {
      const type=canUse(p,'cp',d)?'cp':'rtt';
      spend(p,type,d);p.used++;
      const last=rows.at(-1);
      if (last && last.care && last.members[0]===p.id && last.type===type && add(last.end,1)===d) last.end=d;
      else rows.push({care:true,start:d,end:d,type,members:[p.id],status:'requested'});
    }
    function take(w,required=false) {
      const schedules=people.map(p=>w.dates.filter(d=>onDuty(state,p,d)));
      const counts=schedules.map(d=>d.length);
      if(!counts.some(Boolean))return false;
      const price=Math.round(w.n*config.daily*100)/100;
      if (Math.round((cost+price)*100)>Math.round(spending*100) || people.some((p,j)=>available(p)<counts[j] || (!required && p.used+counts[j]>limit)) ||
          (config.cap!=null && Math.round((stats.forecast+cost+price)*100)>Math.round(config.cap*100)) ||
          breaks.some(b=>overlaps(b,w))) return false;
      if (config.care && sum(people.map(available))-sum(counts)<missing.size-w.covered) return false;
      const offset=rows.length;
      const allocation=[];
      for(const [j,p] of people.entries()){
        const trial={...p,credit:[...p.credit]},dates=schedules[j];
        const assigned=[];
        for(const d of dates){
          const type=canUse(trial,'cp',d)?'cp':'rtt';
          if(!canUse(trial,type,d))return false;
          spend(trial,type,d);
          if(assigned.at(-1)?.type!==type){
            if(assigned.length)assigned.at(-1).end=add(d,-1);
            assigned.push({start:assigned.length?d:w.start,end:w.end,type,members:[p.id],status:'requested'});
          }
        }
        allocation.push({trial,assigned});
      }
      allocation.forEach(({trial,assigned},j)=>{
        Object.assign(people[j],trial,{used:trial.used+counts[j]});
        rows.push(...assigned);
      });
      rows[offset].budget={activities:price};
      for (const d of w.dates) missing.delete(d);
      cost+=price; duration+=w.n; breaks.push(w);
      return true;
    }
    if (config.summer && !existingSummer && !sorted.some(w=>w.summer&&take(w,true))) return result('noSummer');
    // Mandatory summer and care can exceed the optional targets, never the hard limits.
    limit=people[0].used+Math.floor(Math.min(...people.map(available))*fraction);
    if (config.cap!=null) spending=cost+Math.max(0,config.cap-stats.forecast-cost)*fraction;
    for (const w of sorted) if (!w.summer && (i!==2 || w.n/w.dates.length>=2.5)) take(w);
    if (config.care) for (const d of missing) {
      const p=people.filter(p=>canUse(p,'cp',d)||canUse(p,'rtt',d)).sort((a,b)=>available(b)-available(a))[0];
      if (!p||blocked.has(d)||available(p)<1) return result('noCare');
      charge(p,d); missing.delete(d);
    }
    return result(rows.length?null:'emptyIdeas');
  }
  // Compare long-window and efficiency-first passes under identical limits.
  const maximum=[0,1,2].map(rank=>build('maximum',0,rank))
    .sort((a,b)=>Number(!!a.error)-Number(!!b.error)||b.duration-a.duration||a.gaps.length-b.gaps.length)[0];
  return [maximum,build('balanced',1),build('saveDays',2)];
}
