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
  const cases = [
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
