import {add, bounds, overlaps, valid} from './dates.js';
import {validTrips} from './expedition.js';
import {validKit,validImage} from './tripKit.js';
import {validFinance,currencies} from './finance.js';
import {account,withSlot} from './allowance.js';
import {leaveTypes} from './optimizer.js';
import {territories} from './school.js';
import {validRhythm,validHelper} from './rhythm.js';
const key = 'escale-planner-v1';
const isObject = item => item && typeof item === 'object' && !Array.isArray(item);
const string = value => typeof value === 'string';
const label = value => string(value) && value.trim().length > 0;
const color = value => string(value) && /^#[0-9a-f]{6}$/i.test(value);
const amount = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const optional = (value, check) => value === undefined || check(value);
const oneOf = options => value => options.includes(value);
const dateRange = item => isObject(item) && valid(item.start) && valid(item.end) && item.start <= item.end && Date.parse(item.end)-Date.parse(item.start) <= 366*86400000;
const id = item => isObject(item) && label(item.id);
const budget = item => isObject(item) && Object.values(item).every(amount);
const travel = (trip,item) => isObject(trip) && string(trip.destination) &&
  ['packing','stops','bookings'].every(key=>Array.isArray(trip[key]) && trip[key].every(row=>
    isObject(row) && label(row.description) && (key==='packing'?typeof row.done==='boolean':
      valid(row.when) && row.when>=item.start && row.when<=item.end && string(row.hour) &&
      (!row.hour || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row.hour)) && (key!=='bookings'||string(row.reference)))));
function validSmart36(value) {
  const list=(key,check)=>optional(value[key],xs=>Array.isArray(xs)&&xs.every(x=>isObject(x)&&check(x)));
  const bucket=x=>label(x.member)&&['CP','RTT','REC','CET'].includes(x.type);
  return isObject(value)&&optional(value.author,string)
    &&optional(value.weather,x=>isObject(x)&&label(x.place)&&valid(x.day)&&Number.isFinite(x.temp))
    &&list('rules',x=>bucket(x)&&amount(x.max)&&amount(x.carry)&&(x.rate===null||amount(x.rate))&&valid(x.expiry)&&Number.isInteger(x.year)&&x.expiry.startsWith(String(x.year)))
    &&list('debits',x=>bucket(x)&&valid(x.day)&&amount(x.hours)&&x.hours>0&&x.hours<=24&&string(x.status))
    &&list('activities',x=>id(x)&&valid(x.start)&&valid(x.end)&&x.start<=x.end&&string(x.member)&&label(x.title)&&string(x.time)&&['closure','activity'].includes(x.kind))
    &&list('history',x=>amount(x.time)&&string(x.author)&&label(x.title)&&string(x.action))
    &&list('checkpoint',x=>id(x)&&label(x.title)&&dateRange(x)&&string(x.repeat));
}

/** Validate the full state and report the first invalid section. */
export function validate(state) {
  if (!isObject(state) || state.version !== '1.0') throw Error('version');
  if(!optional(state.expedition37,validTrips)||!optional(state.chat39,x=>Array.isArray(x)&&x.length<=12&&x.every(q=>string(q)&&q.length<=280)))throw Error('settings');
  if(!optional(state.smart36,validSmart36))throw Error('settings');
  if(state.studio33!==undefined && !validStudio(state.studio33))throw Error('settings');
  if(!optional(state.kit,validKit)||!optional(state.banner,validImage))throw Error('settings');
  if (!Number.isInteger(state.year) || state.year < 1900 || state.year > 2199) throw Error('year');
  if (!['A','B','C','Corse','DROM'].includes(state.zone)) throw Error('zone');
  if (!optional(state.territory,oneOf(Object.keys(territories)))) throw Error('zone');
  if (state.annual !== undefined && (!isObject(state.annual) || !Object.values(state.annual).every(c=>isObject(c)
    && optional(c.variants,v=>Array.isArray(v)&&v.length===3&&v.every(row=>isObject(row)&&Object.keys(row).every(k=>['cap','daily','maxDays'].includes(k)&&amount(row[k]))))
    && (c.cap===null||amount(c.cap)) && amount(c.daily) && Number.isInteger(c.reserve) && c.reserve>=0
    && ['priority','care','summer'].every(k=>typeof c[k]==='boolean')))) throw Error('settings');
  if(!optional(state.colors,v=>isObject(v)&&['holidays','schoolHolidays','events','vacations'].every(k=>color(v[k]))) ||
    !optional(state.accent,color)||!optional(state.customArea,v=>string(v)&&v.length<=60&&(!v||['manual','file'].includes(state.mode))) ||
    !optional(state.currency,oneOf(currencies)) ||
    !optional(state.palette,oneOf(['ocean','plum','coral'])) ||
    !optional(state.headline,v=>string(v)&&v.length<=80) ||
    !optional(state.textSize,oneOf(['normal','large','compact','comfort'])) ||
    !optional(state.hiddenSections,v=>Array.isArray(v)&&v.every(oneOf(['compare','travel','downloads','agenda','sidebar']))))throw Error('settings');
  if(!optional(state.careRate,amount)||!optional(state.helpers,v=>Array.isArray(v)&&v.every(validHelper)))throw Error('family');
  const checks = {
    family: item => id(item) && optional(item.hours36,x=>amount(x)&&x>0&&x<=24) &&
      optional(item.profile36,x=>isObject(x)&&Object.values(x).every(string))&&validRhythm(item) && label(item.name) && ['parent','child'].includes(item.role) && color(item.color) && optional(item.cp,amount) && optional(item.rtt,amount) && optional(item.custody,valid)
      && optional(item.accrual,amount)
      && optional(item.carry,v=>isObject(v)&&Object.entries(v).every(([y,n])=>/^\d{4}$/.test(y)&&amount(n)))
      && optional(item.expiry,v=>isObject(v)&&Object.entries(v).every(([y,d])=>valid(d)&&d.slice(0,4)===y))
      && optional(item.workdays,v=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(oneOf([1,2,3,4,5])))
      && optional(item.schooled,x => typeof x === 'boolean'),
    holidays: item => isObject(item) && valid(item.date) && label(item.name),
    schoolHolidays: item => dateRange(item) && label(item.name),
    vacations: item => id(item) && dateRange(item) && label(item.title) && leaveTypes.includes(item.type) && optional(item.slot,oneOf(['am','pm','full'])) && optional(item.finance,validFinance)
      && optional(item.travel,t=>travel(t,item)) && optional(item.status,oneOf(['requested','approved','rejected'])) && optional(item.actual,amount)
      && optional(item.due,d=>valid(d)) && optional(item.budget,budget) && optional(item.notes,string)
      && Array.isArray(item.members) && item.members.length && new Set(item.members).size === item.members.length && item.members.every(member => state.family.some(person => person.id === member)),
    events: item => id(item) && dateRange(item) && label(item.title) && optional(item.color,color) && optional(item.repeat,oneOf(['none','weekly','yearly']))
      && optional(item.notes,string) && optional(item.icon,string) && optional(item.reminder,value => Number.isInteger(value) && value >= 0) && optional(item.budget,amount),
    exclusions: item => id(item) && dateRange(item) && label(item.title)
  };
  for (const [section,check] of Object.entries(checks)) {
    const rows = state[section];
    if (!Array.isArray(rows) || !rows.every(check)) throw Error(section);
    if (['family','vacations','events','exclusions'].includes(section) && new Set(rows.map(item => item.id)).size !== rows.length) throw Error(section);
  }
  if (state.calendars !== undefined) {
    if (!isObject(state.calendars)) throw Error('settings');
    for (const section of ['holidays','schoolHolidays']) {
      const entries = state.calendars[section];
      if (!isObject(entries) || !Object.values(entries).every(rows => Array.isArray(rows) && rows.every(checks[section]))) throw Error(section);
    }
  }
  if (!optional(state.mode,oneOf(['internet','manual','file'])) || !optional(state.theme,oneOf(['light','dark','system'])) ||
      !optional(state.dateFormat,oneOf(['short','long','iso'])) || !optional(state.weekStart,oneOf([0,1])) ||
      !optional(state.region,oneOf(['metropole','alsace-moselle',...Object.keys(territories)])) || !optional(state.synced,amount) ||
      !optional(state.sources,value => isObject(value) && ['holidays','schoolHolidays'].every(section => ['online','cache','local','computed','missing','manual','file'].includes(value[section])))) throw Error('settings');
  return state;
}
/** Read and validate a saved planner. */
export function load() {
  const saved = localStorage.getItem(key);
  return saved ? validate(JSON.parse(saved)) : null;
}
/** Persist a planner snapshot. */
export const save = state => localStorage.setItem(key,JSON.stringify(state));
/** Read a cached response for one data source. */
export function readCache(key) {
  try {return JSON.parse(localStorage.getItem('escale-cache:'+key));} catch {return null;}
}
/** Cache a response with its fetch timestamp. */
export function writeCache(key, rows, timestamp) {
  try {localStorage.setItem('escale-cache:'+key,JSON.stringify({rows,timestamp}));} catch { /* The active response remains usable. */ }
}
/** Download a generated file. */
export function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content],{type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
const escape = value => String(value).replaceAll('\\','\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1');
const compact = date => date.replaceAll('-','');
/** Serialize the displayed calendar to all-day iCalendar events. */
export function toICS(state) {
  const year = bounds(state.year);
  const items = [...state.holidays.map(item => ({title:item.name,start:item.date,end:item.date})), ...state.schoolHolidays.map(item => ({...item,title:item.name})),
    ...state.vacations.filter(v=>v.status!=='rejected'),...state.events,...state.exclusions].filter(item => item.repeat && item.repeat !== 'none' ? item.start <= year.end : overlaps(item,year));
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Escale//Planner//FR','CALSCALE:GREGORIAN'];
  items.forEach((item,index) => {
    lines.push('BEGIN:VEVENT','UID:'+encodeURIComponent(item.id ?? item.start+'-'+index)+'@escale.local','DTSTAMP:'+stamp,
      'DTSTART;VALUE=DATE:'+compact(item.start),'DTEND;VALUE=DATE:'+compact(add(item.end,1)),'SUMMARY:'+escape(withSlot(item)));
    if (item.notes) lines.push('DESCRIPTION:'+escape(item.notes));
    if (item.repeat && item.repeat !== 'none') lines.push('RRULE:FREQ='+item.repeat.toUpperCase());
    if (item.reminder > 0) lines.push('BEGIN:VALARM','TRIGGER:-P'+item.reminder+'D','ACTION:DISPLAY','DESCRIPTION:'+escape(item.title),'END:VALARM');
    lines.push('END:VEVENT');
  });
  const encoder = new TextEncoder();
  const fold = line => {
    let output = '', length = 0;
    for (const char of line) {
      const size = encoder.encode(char).length;
      if (length + size > 75) {output += '\r\n '; length = 1;}
      output += char;
      length += size;
    }
    return output;
  };
  return [...lines,'END:VCALENDAR',''].map(fold).join('\r\n');
}
/** Serialize distinct charged leave days, with Excel formula injection protection. */
export function toCSV(state, headings, names) {
  const quote = value => '"' + (/^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? "'" : '') + value.replaceAll('"','""') + '"';
  const rows = state.family.filter(member => member.role === 'parent').flatMap(member =>
    ['cp','rtt'].flatMap(type => [...account(state,member).mask[type]].sort().map(([date,m])=>[date,member.name,names[type]+(m===3?'':m===1?' (AM)':' (PM)')])));
  return '\uFEFF'+[headings,...rows].map(row => row.map(quote).join(';')).join('\r\n');
}

// Keep snapshots separate from the active plan and never nest them in exports.
const archiveKey='escale-snapshots-v1';
export function snapshots(){
  const rows=JSON.parse(localStorage.getItem(archiveKey)??'[]');
  return rows.map(({date,plan})=>({date,plan:validate(plan)}));
}
export function archive(plan){
  const rows=[{date:Date.now(),plan:validate(plan)},...snapshots()].slice(0,5);
  localStorage.setItem(archiveKey,JSON.stringify(rows));
}
export function clearArchive(){localStorage.removeItem(archiveKey);}

function validStudio(s){
 const small=v=>string(v)&&v.length<=200;
 const cash=v=>amount(v)&&v<=1e9;
 const list=(a,check)=>Array.isArray(a)&&a.length<=2000&&a.every(x=>isObject(x)&&check(x));
 return isObject(s)&&typeof s.learn==='boolean'&&list(s.wishes,x=>small(x.name)&&cash(x.target)&&[1,2,3].includes(x.priority))&&
 list(s.pins,x=>small(x.name)&&Number.isFinite(x.lat)&&Math.abs(x.lat)<=90&&Number.isFinite(x.lon)&&Math.abs(x.lon)<=180)&&
 list(s.pack,x=>small(x.label)&&typeof x.done==='boolean')&&
 list(s.vouchers,x=>small(x.name)&&cash(x.value)&&valid(x.until)&&list(x.uses,u=>valid(u.date)&&cash(u.amount)&&u.date<=x.until)&&x.uses.reduce((n,u)=>n+Math.round(u.amount*100),0)<=Math.round(x.value*100))&&
 cash(s.goal)&&list(s.deposits,x=>cash(x.amount)&&valid(x.date))&&
 optional(s.daily,d=>isObject(d)&&Object.values(d).every(cash));
}
