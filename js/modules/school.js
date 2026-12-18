import {remote,offline} from '../modules/network39.js';
import {add, bounds, overlaps, valid} from './dates.js';
export const territories = {
  guadeloupe:['Guadeloupe'], guyane:['Guyane'],
  martinique:['Martinique'], 'la-reunion':['La Réunion'], mayotte:['Mayotte']
};
/** Normalize dataset timestamps, converting official metropolitan dates to date-only values. */
export function schoolDate(value, timezone) {
  if (valid(value)) return value;
  return new Intl.DateTimeFormat('sv-SE', {timeZone:timezone}).format(new Date(value));
}
/** Fetch student periods across both school years intersecting a civil year. */
export async function fetchSchool(year, zone, territory, signal) {
  const location = zone === 'DROM' ? territories[territory][0] : zone === 'Corse' ? 'Corse' : 'Zone '+zone;
  const where = `zones = "${location}" AND annee_scolaire in ("${year-1}-${year}","${year}-${year+1}") AND (population is null OR population = '-' OR population like 'Élèves' OR population like 'élèves')`;
  const records = [];
  for (let offset = 0; ; offset += 100) {
    const query = new URLSearchParams({where,limit:100,offset,order_by:'start_date asc'});
    const response = await remote('https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/records?'+query, {signal});
    if (!response.ok) throw Error(response.status);
    const page = await response.json();
    records.push(...page.results);
    if (offset + 100 >= page.total_count || page.results.length < 100) break;
  }
  // The dataset encodes civil dates at Paris midnight, including for overseas academies.
  const normalized = records.filter(record => record.description && record.start_date).map(record => ({
    name:record.description, start:schoolDate(record.start_date,'Europe/Paris'),
    resume:schoolDate(record.end_date ?? record.start_date,'Europe/Paris')
  }));
  const periods = new Map();
  for (const {name,start,resume} of normalized) {
    if (/rentrée|prérentrée/i.test(name)) continue;
    const back = normalized.find(row => /rentrée scolaire/i.test(row.name) && !/prérentrée/i.test(row.name) && row.start > start);
    const end = resume > start ? add(resume,-1) : /été/i.test(name) ? (back ? add(back.start,-1) : null) : start;
    if (end && overlaps({start,end},bounds(year))) periods.set(start+'|'+end,{name,start,end});
  }
  if (!periods.size) throw Error('school');
  return [...periods.values()];
}
