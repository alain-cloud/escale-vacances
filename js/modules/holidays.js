import {remote,offline} from '../modules/network39.js';
import {add, valid} from './dates.js';
const fixed = {
  '01-01':'Jour de l’an','05-01':'Fête du Travail','05-08':'Victoire de 1945',
  '07-14':'Fête nationale','08-15':'Assomption','11-01':'Toussaint','11-11':'Armistice','12-25':'Noël'
};
const local = {'guadeloupe':'05-27','guyane':'06-10','la-reunion':'12-20','martinique':'05-22','mayotte':'04-27'};
/** Compute Gregorian Easter Sunday using the Meeus/Jones/Butcher algorithm. */
export function easter(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return year + '-' + String(Math.floor(n / 31)).padStart(2, '0') + '-' + String(n % 31 + 1).padStart(2, '0');
}
/** Compute public holidays for metropolitan France and supported regions. */
export function holidays(year, region = 'metropole') {
  const sunday = easter(year);
  const dates = Object.entries(fixed).map(([date,name]) => ({date: year + '-' + date, name}));
  dates.push(...[[1,'Lundi de Pâques'],[39,'Ascension'],[50,'Lundi de Pentecôte']].map(([n,name]) => ({date:add(sunday,n),name})));
  if (region === 'alsace-moselle') dates.push({date:add(sunday,-2),name:'Vendredi saint'},{date:year+'-12-26',name:'Saint Étienne'});
  if (local[region]) dates.push({date:year+'-'+local[region],name:'Abolition de l’esclavage'});
  return dates.sort((a,b) => a.date.localeCompare(b.date));
}
/** Fetch and validate public holidays for the requested year and region. */
export async function fetchHolidays(year, region, signal) {
  const response = await remote('https://calendrier.api.gouv.fr/jours-feries/'+region+'/'+year+'.json', {signal});
  if (!response.ok) throw Error(response.status);
  const entries = Object.entries(await response.json());
  if (!entries.length || entries.some(([date,name]) => !valid(date) || !date.startsWith(year+'-') || typeof name !== 'string')) throw Error('holidays');
  return entries.map(([date,name]) => ({date,name})).sort((a,b) => a.date.localeCompare(b.date));
}
