import {bounds,days,includes,weekend,add} from './dates.js';
import {onDuty,atHome,onBreak,provider,breaks,shift} from './rhythm.js';
import {account,canUse,round} from './allowance.js';

export function carePlan(state){
  const {start,end}=bounds(state.year);
  const children=state.family.filter(p=>p.role==='child');
  const parents=state.family.filter(p=>p.role==='parent').map(p=>({...p,...account(state,p)}));
  const rows=[];
  let together=0,longest=0,run=0,spent=0;
  const unknown=children.some(p=>p.schooled!==false&&!breaks(state,p).length)||!!state.schoolPending;
  for(const date of days(start,end)){
    const home=children.filter(c=>atHome(c,date));
    const need=home.filter(c=>c.schooled===false||weekend(date)||onBreak(state,c,date)||state.holidays.some(h=>h.date===date));
    const status=parents.map(p=>{
      if(!onDuty(state,p,date))return {key:'available',free:3};
      const free=p.busy.get(date)??0;
      const remote=state.vacations.some(v=>v.status!=='rejected'&&v.type==='remote'&&v.members.includes(p.id)&&includes(v,date));
      const key=free===3?'vacations':remote?'remote':shift(p,date)==='N'?'nightShift':'atWork';
      return {key,free,remote};
    });
    if(parents.length&&status.every(s=>s.free===3)&&home.length===children.length&&!state.exclusions.some(v=>includes(v,date))){
      together++;longest=Math.max(longest,++run);
    }else run=0;
    if(!need.length)continue;
    const mask=status.reduce((m,p)=>m|p.free,0);
    const helper=mask===3?null:provider(state,date);
    const solution=mask===3?'covered':helper?'helper':status.some(s=>s.remote)?'checkRemote':'needCare';
    const candidate=mask!==3&&!state.exclusions.some(v=>includes(v,date))?
      parents.filter(p=>!p.busy.has(date)&&!state.vacations.some(v=>v.status!=='rejected'&&v.members.includes(p.id)&&includes(v,date))&&
        (canUse(p,'cp',date)||canUse(p,'rtt',date))).sort((a,b)=>b.cp+b.rtt-a.cp-a.rtt)[0]:null;
    const cost=(helper?.price??state.careRate??0)*need.length*(mask===3?0:1);
    spent+=cost;
    rows.push({date,need,status,solution,helper,cost,candidate});
  }
  const used=parents.map(p=>p.usedCP+p.usedRTT);
  const shares=parents.map(p=>(p.usedCP+p.usedRTT)/Math.max(1,p.usedCP+p.usedRTT+p.cp+p.rtt));
  const cap=state.annual?.[state.year]?.cap;
  const trips=state.vacations.filter(v=>v.status!=='rejected'&&v.start.startsWith(String(state.year)));
  const total=spent+trips.reduce((n,v)=>n+(v.actual??Object.values(v.budget??{}).reduce((a,b)=>a+b,0)),0);
  const percent=n=>Math.max(0,Math.min(100,Math.round(n*100)));
  const metrics={together,fairness:used.length>1?percent(1-(Math.max(...used)-Math.min(...used))/Math.max(1,...used)):null,
    careCover:rows.length&&!unknown?percent(rows.filter(r=>r.solution==='covered'||r.helper).length/rows.length):null,
    budgetFit:cap==null?null:percent(total?cap/total:1),longest,
    balanceIndex:shares.length>1?percent(1-Math.max(...shares)+Math.min(...shares)):null};
  return {parents,rows,metrics,spent:round(spent),unknown,total:round(total)};
}
