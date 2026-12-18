import {remote,offline} from '../modules/network39.js';
import {add,bounds,days,valid} from './dates.js';
import {easter} from './holidays.js';

export const traditions = ['christian','muslim','jewish'];
const christianMovable = [[-46,'ashWednesday'],[-7,'palmSunday'],[-2,'goodFriday'],[0,'easterSunday'],[39,'ascensionDay'],[49,'pentecostSunday']];
const christianFixed = [['01-06','epiphany'],['08-15','assumptionDay'],['11-01','allSaints'],['12-25','christmasDay']];
const muslimDates = {'1:1':'hijriNewYear','1:10':'ashura','3:12':'mawlid','9:1':'ramadan','10:1':'eidFitr','12:9':'arafah','12:10':'eidAdha'};
const jewishHolidays = [
  ['Tishri',1,2,'roshHashana'],['Tishri',10,10,'yomKippur'],['Tishri',15,21,'sukkot'],
  ['Tishri',22,22,'sheminiAtzeret'],['Tishri',23,23,'simchatTorah'],['Nisan',15,22,'pesach'],
  ['Sivan',6,7,'shavuot'],['Av',9,9,'tishaBav'],['Shevat',15,15,'tuBiShvat']
];

/** Calculate observances for the selected civil year without network access. */
export function religiousDates(year,tradition) {
  if (tradition==='christian') return [
    ...christianFixed.map(([date,key])=>({date:year+'-'+date,key})),
    ...christianMovable.map(([offset,key])=>({date:add(easter(year),offset),key}))
  ].sort((a,b)=>a.date.localeCompare(b.date));
  const calendar = tradition==='muslim' ? 'islamic-umalqura' : 'hebrew';
  const dateFormat = new Intl.DateTimeFormat('en',{calendar,timeZone:'UTC',month:tradition==='muslim'?'numeric':'long',day:'numeric'});
  const yearRange=bounds(year);
  const rows=[];
  let hanukkahStart;
  for (const date of days(add(yearRange.start,-8),yearRange.end)) {
    const parts = dateFormat.formatToParts(new Date(date));
    const month = parts.find(part=>part.type==='month')?.value;
    const day = Number(parts.find(part=>part.type==='day')?.value);
    let key;
    if (tradition==='muslim') key=muslimDates[month+':'+day];
    else {
      if (month==='Kislev'&&day===25) hanukkahStart=date;
      if (hanukkahStart && date<=add(hanukkahStart,7)) key='hanukkah';
      else if (['Adar','Adar II'].includes(month)&&day===14) key='purim';
      else key=jewishHolidays.find(([name,start,end])=>name===month&&day>=start&&day<=end)?.[3];
      if (month==='Av' && day===9 && new Date(date).getUTCDay()===6) key=undefined;
      if (month==='Av' && day===10 && new Date(date).getUTCDay()===0) key='tishaBav';
    }
    if (key && date>=yearRange.start) rows.push({date,key});
  }
  return rows;
}

const hebcalNames = [
  ['Rosh Hashana','roshHashana'],['Yom Kippur','yomKippur'],['Sukkot','sukkot'],['Shmini Atzeret','sheminiAtzeret'],
  ['Simchat Torah','simchatTorah'],['Pesach','pesach'],['Shavuot','shavuot'],['Chanukah','hanukkah'],
  ['Purim','purim'],['Tu BiShvat','tuBiShvat'],['Tish’a B’Av','tishaBav'],["Tish'a B'Av",'tishaBav']
];

/** Fetch supported diaspora observances from Hebcal, using bilingual message keys. */
export async function fetchJewishDates(year,signal) {
  const params=new URLSearchParams({v:'1',cfg:'json',year:String(year),maj:'on',min:'on',mf:'on',i:'off',c:'off'});
  const response=await remote('https://www.hebcal.com/hebcal?'+params,{signal});
  if (!response.ok) throw Error(response.status);
  const {items}=await response.json();
  if (!Array.isArray(items)) throw Error('Hebcal');
  const unique=new Map(religiousDates(year,'jewish').filter(item=>item.key==='hanukkah').map(item=>[item.date+'|'+item.key,item]));
  let received=0;
  for (const item of items) {
    if (item?.category!=='holiday' || !valid(item.date) || !item.date.startsWith(year+'-') || typeof item.title!=='string') continue;
    const title=item.title.replace(/^Erev /,'');
    const key=hebcalNames.find(([name])=>title===name || title.startsWith(name+' ') && !/Katan|Meshulash|Sheni/.test(title))?.[1];
    if (!key || key==='hanukkah') continue;
    received++;
    const eve=item.title.startsWith('Erev ');
    unique.set(item.date+'|'+key,{date:item.date,key,eve});
  }
  if (!received) throw Error('Hebcal');
  return [...unique.values()];
}
