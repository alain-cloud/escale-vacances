import {account,canUse,clashes,alternative} from './modules/allowance.js';
import {fuel,totals,settle} from './modules/finance.js';
import {analyze} from './modules/insights.js';
import {searchRows,reschedule} from './modules/explore.js';
import {calendarLinks,dueReminders} from './modules/integrations.js';
import {summary,scenarios} from './modules/annual.js';
import {religiousDates} from './modules/religious.js';
import {add,bounds,days,valid} from './modules/dates.js';
import {easter,holidays} from './modules/holidays.js';
import {schoolDate} from './modules/school.js';
import {conflicts,leaveDates,occurrences,optimize,workingDays} from './modules/optimizer.js';
import {toCSV,toICS,validate} from './modules/storage.js';

const year = 2027, yearRange = bounds(year);
const parent = {id:'p',name:'Parent',role:'parent',color:'#123456',cp:25,rtt:10};
const child = {id:'c',name:'Enfant',role:'child',color:'#654321',schooled:true};
const state = {version:'1.0',year,zone:'C',family:[parent,child],holidays:holidays(year),
  schoolHolidays:[{name:'Pont',start:'2027-05-07',end:'2027-05-07'}],vacations:[],events:[],exclusions:[]};
const trip = {id:'t',title:'Voyage',start:'2027-05-06',end:'2027-05-10',type:'trip',members:['p','c'],budget:{transport:50}};
const equal = (actual,expected) => {
  if (JSON.stringify(actual)!==JSON.stringify(expected)) throw Error(JSON.stringify(actual)+' ≠ '+JSON.stringify(expected));
};
const check = (condition) => equal(Boolean(condition),true);
const rejects = (candidate,section) => {
  try {validate(candidate);} catch (issue) {equal(issue.message,section);return;}
  throw Error('Import accepté');
};
/** Run pure regression checks and return individual results. */
export async function tests() {
  const targets={cap:3000,daily:85,priority:true,reserve:3,care:false,summer:true};
  const cases = [
    ['AM and PM are independent and overlapping RTT takes precedence per slot',()=>{
      const morning={...trip,start:'2027-05-07',end:'2027-05-07',slot:'am'};
      const afternoon={...morning,id:'pm',slot:'pm',type:'rtt'};
      const plan={...state,vacations:[morning,{...morning,id:'again'},afternoon]};
      const a=account(plan,parent);
      equal([a.usedCP,a.usedRTT,a.off.size],[0.5,0.5,1]);
      equal(summary(plan).gaps,[]);
      equal(summary({...state,vacations:[morning]}).gaps,[morning.start]);
      equal(analyze(plan).values.charged,1);
      equal(account({...plan,vacations:[{...morning,slot:'full'},afternoon]},parent).usedCP,0.5);
      check(toICS(plan).includes('(AM)'));
      check(toCSV(plan,['a','b','c'],{cp:'CP',rtt:'RTT'}).includes('RTT (PM)'));
    }],
    ['Accrual, year-specific carryover, expiry and future reservations',()=>{
      const p={...parent,accrual:1.5,carry:{2027:2},expiry:{2027:'2027-04-30'}};
      const a=account({...state,vacations:[{...trip,start:'2027-02-01',end:'2027-02-04'}]},p);
      equal([a.credit[0],a.credit[1],a.cp],[3.5,1,16]);
      equal(canUse(a,'cp','2027-01-08',2),false);
      equal(canUse(a,'rtt','2027-04-30'),true);
      equal(canUse(a,'rtt','2027-05-01'),false);
      equal(account({...state,year:2028},p).cp,18);
      check(account({...state,vacations:[{...trip,type:'rtt'}]},p).late);
    }],
    ['Suggestions respect RTT expiry and individual day limits',()=>{
      const plan={...state,family:[{...parent,cp:0,expiry:{2027:'2027-04-30'}},child]};
      check(optimize(plan).every(w=>w.start<='2027-04-30'));
      const before=JSON.stringify(plan);
      for(const proposal of scenarios(plan,{...targets,reserve:0,maxDays:2,summer:false},'2027-01-01')){
        check(proposal.people.every(p=>p.used<=2));
        check(proposal.rows.every(row=>row.start<='2027-04-30'));
      }
      equal(JSON.stringify(plan),before);
    }],
    ['Conflict resolution ignores complementary slots and skips blocked periods',()=>{
      const a={...trip,start:'2027-05-07',end:'2027-05-07',slot:'am'};
      const plan={...state,vacations:[a],exclusions:[{start:'2027-05-08',end:'2027-05-10'}]};
      equal(clashes(plan,{...a,id:'b',slot:'pm'}).length,0);
      equal(alternative(plan,{...a,id:'b'}),'2027-05-11');
    }],
    ['Budget, deposits, reimbursements, savings and fuel',()=>{
      const parties=[{name:'A',deposit:200,paid:0,shares:1},{name:'B',deposit:0,paid:100,shares:1}];
      const v={...trip,budget:{transport:800},finance:{parties,limit:700,saved:50,monthly:100}};
      const x=totals(v);
      equal([x.paid,x.remaining,x.needed,x.months,x.excess],[300,500,450,5,100]);
      equal(x.transfers,[{from:'B',to:'A',amount:50}]);
      equal(fuel(500,6,2),60);
      equal(totals({...v,actual:600}).remaining,300);
      validate({...state,vacations:[v]});
      rejects({...state,vacations:[{...v,slot:'evening'}]},'vacations');
      rejects({...state,vacations:[{...v,finance:{...v.finance,monthly:-1}}]},'vacations');
    }],
    ['Weighted reimbursements conserve cents',()=>{
      const r=settle([{name:'A',deposit:0,paid:100,shares:2},{name:'B',deposit:0,paid:0,shares:1}]);
      equal(r.rows.map(x=>x.share),[66.67,33.33]);
      equal(r.transfers,[{from:'B',to:'A',amount:33.33}]);
    }],
    ['Garde alternée, semaines avant et après la date de référence',()=>{
      const plan={...state,family:[parent,{...child,custody:'2027-05-10'}],
        schoolHolidays:[{name:'Mai',start:'2027-05-03',end:'2027-05-21'}]};
      equal(summary(plan).school,['2027-05-10','2027-05-11','2027-05-12','2027-05-13','2027-05-14']);
      equal(conflicts(trip,plan).away,[child.name]);
      equal(conflicts({...trip,start:'2027-05-10'},plan).away,[]);
    }],
    ['Temps partiel, couverture et calendrier thermique',()=>{
      const plan={...state,family:[{...parent,workdays:[1,2,3,4]},child]};
      equal(summary(plan).gaps,[]);
      const report=analyze({...plan,vacations:[trip]});
      equal(report.values.charged,1);
      equal(report.dates.find(d=>d.date==='2027-05-07').free,true);
      equal(leaveDates({...plan,vacations:[trip]},parent.id,'cp'),['2027-05-10']);
    }],
    ['Scénarios annuels avec rythmes différents',()=>{
      const plan={...state,family:[{...parent,workdays:[1,2,4,5]},{...parent,id:'q',workdays:[1,3]},child]};
      for(const proposal of scenarios(plan,targets,'2027-03-01')){
        check(!proposal.error);
        for(const p of proposal.people){
          const applied={...plan,vacations:proposal.rows};
          equal(leaveDates(applied,p.id,'cp').length,p.usedCP);
          equal(leaveDates(applied,p.id,'rtt').length,p.usedRTT);
        }
      }
    }],
    ['Validation des rythmes et préférences internationales',()=>{
      rejects({...state,family:[{...child,custody:'2027-02-29'}]},'family');
      rejects({...state,family:[{...parent,workdays:[2,2]}]},'family');
      rejects({...state,currency:'INVALID'},'settings');
      rejects({...state,mode:'internet',customArea:'Lima'},'settings');
      validate({...state,mode:'manual',customArea:'Lima',currency:'CAD',palette:'coral'});
    }],
    ['Thermal calendar includes leap dates and respects year boundaries',()=>{
      const plan={...state,year:2028,holidays:holidays(2028),schoolHolidays:[]};
      const r=analyze(plan);
      equal(r.dates.length,366);equal(r.dates[59].date,'2028-02-29');
      equal(r.values.coverage,null);
      check(r.dates.every(d=>!d.possible||d.start>='2028-01-01'&&d.end<='2028-12-31'));
      equal(r.values.working+r.values.free,366);
    }],
    ['One extra date joins Ascension and the weekend unless blocked',()=>{
      const day=plan=>analyze(plan).dates.find(d=>d.date==='2027-05-07');
      equal(day(state).score,4);
      equal(day({...state,exclusions:[{start:'2027-05-08',end:'2027-05-08'}]}).score,2);
      equal(day({...state,exclusions:[trip]}).blocked,true);
      equal(day({...state,family:[{...parent,cp:0,rtt:0}]}).possible,false);
    }],
    ['Family totals, separate balances and overlapping plans',()=>{
      const other={...parent,id:'other'};
      const plan={...state,family:[parent,other],vacations:[trip,{...trip,id:'second',type:'rtt',members:['p'],budget:{}},{...trip,id:'no',status:'rejected',members:['other']}]};
      const r=analyze(plan);
      equal(r.parents[0].usedRTT,2);equal(r.parents[0].usedCP,0);
      equal(r.values.charged,2);equal(r.monthly[4].charged,2);
      equal(r.values.forecast,50);equal(r.values.coverage,100);
      equal(r.dates.find(d=>d.date==='2027-05-07').need.length,1);
      equal(r.monthly.reduce((n,m)=>n+m.opportunities,0),r.values.opportunities);
    }],
    ['Incomplete calendars omit annual coverage and mark unknown dates',()=>{
      const report=analyze({...state,sources:{schoolHolidays:'online'}});
      equal(report.values.uncovered,null);equal(report.dates.at(-1).school,null);
      equal(analyze({...state,schoolPending:yearRange}).values.coverage,null);
    }],
    ['Search combines text, people, amounts, dates and status',()=>{
      const plan={...state,vacations:[{...trip,status:'requested',travel:{destination:'Évian',bookings:[{reference:'R-856'}]}}]};
      const filters={query:'evian R-856',person:'p',min:'50',max:'50',from:trip.end,status:'requested',kind:'trip'};
      equal(searchRows(plan,filters).length,1);
      for(const change of [{from:add(trip.end,1)},{person:'missing'},{status:'approved'},{max:'49'},{kind:'cp'}])
        equal(searchRows(plan,{...filters,...change}).length,0);
    }],
    ['Search across years and recurring events',()=>{
      const plan={...state,events:[{start:'2026-03-01',end:'2026-03-01',repeat:'yearly',title:'Birthday'}],
        vacations:[{...trip,start:'2026-01-01',end:'2026-01-02'}]};
      equal(searchRows(plan,{section:'events'})[0].start,'2027-03-01');
      equal(searchRows(plan,{section:'vacations'}).length,0);
      equal(searchRows(plan,{section:'vacations',scope:'all'}).length,1);
    }],
    ['Moving trips preserves duration, reservations and payment deadline',()=>{
      const original={...trip,due:'2027-04-01',travel:{bookings:[{when:trip.start}],stops:[{when:trip.end}]}};
      const next=reschedule(original,'2027-05-07','2027-05-14');
      equal([next.start,next.end,next.due],['2027-05-13','2027-05-17',original.due]);
      equal(next.travel.bookings[0].when,next.start);
      equal(next.travel.stops[0].when,next.end);
      equal(original.travel.bookings[0].when,trip.start);
    }],
    ['Calendar providers preserve all-day boundaries and private fields',()=>{
      const title='Été & hiver #1';
      const links=calendarLinks({...trip,title,start:'2027-12-30',end:'2027-12-31',notes:'private'});
      equal(Object.keys(links).length,3);
      for(const [name,url] of Object.entries(links)){
        const params=new URL(url).searchParams;
        check(!url.includes('private'));
        if(name==='Google Calendar'){
          equal(params.get('text'),title);equal(params.get('dates'),'20271230/20280101');
        }else{
          equal(params.get('subject'),title);equal(params.get('allday'),'true');
          equal(params.get('startdt'),'2027-12-30T00:00:00');equal(params.get('enddt'),'2028-01-01T00:00:00');
        }
      }
    }],
    ['Reminders respect recurrence, zero lead, rejection and deadlines',()=>{
      const event={id:'a',title:'Train',start:'2027-04-29',end:'2027-04-29',repeat:'weekly',reminder:2};
      const plan={...state,events:[event,{...event,id:'b',reminder:0}],
        vacations:[{...trip,due:'2027-05-04'},{...trip,id:'no',status:'rejected',due:'2027-05-04'}]};
      equal(dueReminders(plan,'2027-05-04',3).map(r=>r.kind),['due','events','vacations']);
      equal(dueReminders(plan,'2027-05-04',0).map(r=>r.kind),['events']);
      equal(dueReminders(plan,'2027-05-07',3),[]);
    }],
    ['Travel backup and date validation',()=>{
      const travel={destination:'Nice',stops:[],bookings:[{when:trip.start,hour:'11:00',description:'Train',reference:'ABC'}],packing:[{description:'Hat',done:true}]};
      const snapshot={...state,vacations:[{...trip,travel}]};
      equal(validate(JSON.parse(JSON.stringify(snapshot))).vacations[0].travel,travel);
      travel.bookings[0].when=add(trip.end,1);
      rejects(snapshot,'vacations');
    }],
    ['Annual spending and requested leave',()=>{
      const report=summary({...state,vacations:[{...trip,status:'requested',actual:0}]});
      equal([report.planned,report.actual,report.forecast,report.gaps.length],[50,0,0,0]);
      equal(report.monthly[4].planned,50);
      equal(report.parents[0].cp,23);
    }],
    ['Rejected leave releases dates, costs and calendar exports',()=>{
      const rejected={...state,vacations:[{...trip,status:'rejected'}]};
      const report=summary(rejected);
      equal([report.forecast,report.parents[0].cp,report.gaps.length],[0,25,1]);
      check(!toICS(rejected).includes(trip.title));
    }],
    ['Annual settings and status validation',()=>{
      validate({...state,annual:{2027:targets},vacations:[{...trip,due:'2027-01-03',actual:42,status:'approved'}]});
      rejects({...state,annual:{2027:{...targets,reserve:-1}}},'settings');
      for(const props of [{status:'invalid'},{actual:-1},{due:'2027-02-29'}])
        rejects({...state,vacations:[{...trip,...props}]},'vacations');
    }],
    ['Annual scenarios respect summer, quotas, budget and blackouts',()=>{
      const family=[parent,{...parent,id:'other',cp:4,rtt:20}];
      const input={...state,family,exclusions:[{...trip,id:'block'}]};
      const choices=scenarios(input,targets,'2027-03-01');
      equal(choices.length,3);
      for(const plan of choices){
        equal(plan.error,null);
        check(plan.breaks.some(b=>b.summer&&b.n===14));
        check(plan.rows.every(r=>r.start>='2027-03-01'&&(r.end<trip.start||r.start>trip.end)));
        const applied=validate({...input,vacations:plan.rows.map((r,i)=>({...r,title:'Test',id:String(i)}))});
        const report=summary(applied);
        equal(report.forecast,plan.cost);
        check(plan.cost<=targets.cap);
        report.parents.forEach((p,i)=>{
          equal([p.cp,p.rtt],[plan.people[i].cp,plan.people[i].rtt]);
          check(p.cp>=0&&p.rtt>=0&&p.cp+p.rtt>=targets.reserve);
        });
      }
      check(choices[0].duration>=choices[2].duration);
    }],
    ['Childcare fills gaps even without a travel budget',()=>{
      const config={...targets,cap:0,care:true,summer:false};
      for(const plan of scenarios(state,config,yearRange.start)){
        equal(plan.error,null);equal(plan.cost,0);
        equal(summary({...state,vacations:plan.rows}).gaps,[]);
      }
      equal(scenarios({...state,schoolPending:yearRange},config,yearRange.start)[0].error,'incomplete');
      equal(scenarios({...state,exclusions:[trip]},config,yearRange.start)[0].error,'noCare');
    }],
    ['Impossible requirements never produce applicable plans',()=>{
      check(scenarios(state,{...targets,cap:0},yearRange.start).every(p=>p.error==='noSummer'));
      check(scenarios(state,{...targets,reserve:36},yearRange.start).every(p=>p.error==='noReserve'));
    }],
    ['Année bissextile et dates invalides',()=>{equal([...days('2028-02-28','2028-03-01')].length,3);check(!valid('2027-02-29'));}],
    ['Changement d’heure',()=>equal(add('2027-03-28',1),'2027-03-29')],
    ['Pâques, Ascension et Pentecôte',()=>{equal(easter(2027),'2027-03-28');check(state.holidays.some(item=>item.date==='2027-05-06'));check(state.holidays.some(item=>item.date==='2027-05-17'));}],
    ['Jours fériés régionaux',()=>{check(holidays(year,'alsace-moselle').some(item=>item.date==='2027-12-26'));check(holidays(year,'martinique').some(item=>item.date==='2027-05-22'));}],
    ['Dates scolaires en heure locale',()=>equal(schoolDate('2027-05-06T22:00:00+00:00','Europe/Paris'),'2027-05-07')],
    ['Jours ouvrés hors fériés',()=>equal(workingDays(trip,state.holidays),['2027-05-07','2027-05-10'])],
    ['Décompte sans doublons',()=>equal(leaveDates({...state,vacations:[trip,{...trip,id:'t2',type:'cp'}]},'p','cp'),['2027-05-07','2027-05-10'])],
    ['Congés à cheval sur deux années',()=>equal(leaveDates({...state,vacations:[{...trip,start:'2026-12-31',end:'2027-01-04'}]},'p','cp'),['2027-01-04'])],
    ['Pont de l’Ascension et alignement scolaire',()=>check(optimize(state).some(item=>item.start==='2027-05-06'&&item.duration===4&&item.cost===1&&item.school))],
    ['Exclusion du classement',()=>check(!optimize({...state,exclusions:[{start:'2027-05-07',end:'2027-05-07'}]}).some(item=>item.start<='2027-05-07'&&item.end>='2027-05-07'))],
    ['Événement hebdomadaire',()=>equal(occurrences([{start:'2026-12-31',end:'2026-12-31',repeat:'weekly'}],{start:'2027-01-01',end:'2027-01-10'}).map(item=>item.start),['2027-01-07'])],
    ['Événement annuel bissextile',()=>equal(occurrences([{start:'2024-02-29',end:'2024-02-29',repeat:'yearly'}],yearRange),[])],
    ['Conflits de voyage',()=>{const result=conflicts(trip,{...state,exclusions:[trip],events:[trip]});equal(result.missed,['2027-05-10']);equal(result.exclusion.length,1);equal(result.events.length,1);}],
    ['Absence de calendrier publié : conflit scolaire incertain',()=>{
      const result=conflicts(trip,{...state,schoolPending:{start:'2027-05-10',end:'2027-12-31'}});
      equal(result.missed,[]);
      equal(result.uncertain,['2027-05-10']);
    }],
    ['Fêtes chrétiennes mobiles recalculées selon l’année',()=>{
      equal(religiousDates(2027,'christian').find(item=>item.key==='easterSunday')?.date,'2027-03-28');
      equal(religiousDates(2028,'christian').find(item=>item.key==='easterSunday')?.date,'2028-04-16');
    }],
    ['Calendrier hégirien : fêtes datées de l’année choisie',()=>{
      const rows=religiousDates(2027,'muslim');
      check(rows.some(item=>item.key==='ramadan'));
      check(rows.some(item=>item.key==='eidFitr'));
      check(rows.every(item=>item.date.startsWith('2027-')));
    }],
    ['Calendrier hébraïque : fêtes à cheval sur le Nouvel An civil',()=>{
      check(religiousDates(2027,'jewish').some(item=>item.key==='roshHashana'&&item.date==='2027-10-02'));
      check(religiousDates(2028,'jewish').some(item=>item.key==='hanukkah'&&item.date==='2028-01-01'));
    }],
    ['Validation des imports',()=>{equal(validate(state),state);rejects({...state,year:'2027'},'year');rejects({...state,vacations:[{...trip,end:'2027-05-01'}]},'vacations');rejects({...state,vacations:[{...trip,members:['introuvable']}]},'vacations');}],
    ['ICS à fin exclusive et rappels',()=>{const output=toICS({...state,events:[{...trip,repeat:'weekly',reminder:2}]});check(output.includes('DTEND;VALUE=DATE:20270511'));check(output.includes('RRULE:FREQ=WEEKLY'));check(output.includes('TRIGGER:-P2D'));}],
    ['CSV des jours dédupliqués',()=>{const csv=toCSV({...state,vacations:[trip,trip]},['Date','Membre','Type'],{cp:'CP',rtt:'RTT'});equal(csv.split('\r\n').length,3);}]
  ];
  return Promise.all(cases.map(async ([name,run])=>{
    try {await run();return {name,ok:true};} catch (issue) {return {name,ok:false,error:issue.message};}
  }));
}
if (typeof document !== 'undefined') {
  const outcomes = await tests();
  for (const {name,ok,error} of outcomes) {
    const row=document.createElement('li');
    row.textContent=ok?'✓ '+name:'✗ '+name+' — '+error;
    document.querySelector('#results').append(row);
  }
  document.querySelector('#result').textContent=outcomes.filter(item=>item.ok).length+' / '+outcomes.length+' tests réussis.';
}
