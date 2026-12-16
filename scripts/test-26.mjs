import assert from 'node:assert/strict';
import {carePlan} from '../js/modules/care.js';
import {validRhythm,onDuty,atHome} from '../js/modules/rhythm.js';
import {pack,unpack,household,record} from '../js/modules/vault.js';

const anchor='2027-01-04';
const parent={role:'parent',id:'p',cp:20,rtt:4,anchor,rotation:'DN-',country:'BE',closed:['2027-01-07']};
const child={role:'child',id:'c',anchor,custodyCycle:'110',schoolZone:'B'};
const state={year:2027,holidays:[{date:anchor}],schoolHolidays:[],zones:{B:[{start:anchor,end:'2027-01-08'}]},
  exclusions:[],events:[],family:[parent,child],careRate:40,vacations:[],helpers:[
    {name:'Centre',start:anchor,end:anchor,week:[1],price:15},
    {name:'Mamie',start:anchor,end:anchor,week:[1],price:0}]};
assert(validRhythm(parent)&&validRhythm(child));
assert(!validRhythm({...parent,rotation:['N']}));
assert(onDuty(state,parent,anchor));
assert(!onDuty(state,parent,'2027-01-07'));
assert(!atHome(child,'2027-01-06'));
const row=(date)=>carePlan(state).rows.find(r=>r.date===date);
assert.equal(row(anchor).helper.name,'Mamie');
state.helpers.pop();
assert.equal(row(anchor).cost,15);
assert.equal(row('2027-01-05').status[0].key,'nightShift');
assert.equal(row('2027-01-05').cost,40);
state.vacations.push({id:'v',members:['p'],type:'remote',start:anchor,end:'2027-01-05'});
assert.equal(row('2027-01-05').solution,'checkRemote');
assert.equal(row('2027-01-07').solution,'covered');
console.log('✓ Cycles, pays, zone scolaire, garde, télétravail et tarifs');

const home=household('A',state);
record(home,{...state,vacations:[]});
assert.equal(home.trash[0].item.id,'v');
assert.equal(home.log[0].action,'delete');
home.trash[0].time-=31*86400000;
record(home,home.plan);
assert.equal(home.trash.length,0);
const data={homes:[home,household('B',state)]};
const file=await pack(data,'test password');
assert.deepEqual(await unpack(file,'test password'),data);
await assert.rejects(unpack(file,'wrong password'));
await assert.rejects(unpack({...file,iv:'AAAAAAAAAAAAAAAA'},'test password'));
console.log('✓ Historique, corbeille et restauration chiffrée de plusieurs foyers');
