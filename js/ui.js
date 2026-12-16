let messages = {};
/** Load a UI locale. */
export async function locale(language = 'fr',isCurrent=()=>true) {
  const response = await fetch(new URL('./i18n/'+language+'.json?v=29',import.meta.url));
  if (!response.ok) throw Error(response.status);
  const next = await response.json();
  if (!isCurrent()) return false;
  messages = next;
  document.documentElement.lang = language;
  return true;
}
/** Look up a translated message and substitute named parameters. */
export const t = (key, values = {}) => (messages[key] ?? key).replaceAll('€',document.documentElement.dataset.currency==='EUR'?'€':(document.documentElement.dataset.currency??'€')).replace(/\{(\w+)\}/g,(_,name) => values[name] ?? '');
/** Escape text before interpolation in HTML. */
export const e = value => String(value ?? '').replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
/** Render a translated message as escaped HTML. */
export const h = (key,values) => e(t(key,values));
const paths = {
  search:'<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/>',
  move:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3m14-6 3 3-3 3M9 19l3 3 3-3"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2Z"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-.8 2.4-2 .9-2.3-.9-2 3.4 1.8 1.7v3l-1.8 1.7 2 3.4 2.3-.9 2 .9L10 21h4l.8-2.4 2-.9 2.3.9 2-3.4-1.8-1.7v-3l1.8-1.7-2-3.4-2.3.9-2-.9L14 3z"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>', down:'<path d="m6 9 6 6 6-6"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  pin:'<path d="M20 10c0 5-8 10-8 10s-8-5-8-10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  sparkle:'<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>',
  users:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3M16 4a3 3 0 0 1 0 6m5 10v-3a4 4 0 0 0-3-4"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01"/>',
  undo:'<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12"/>',
  redo:'<path d="m16 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  refresh:'<path d="M20 7a9 9 0 1 0 1 9m-1-13v5h-5"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>'
};
/** Render a decorative line icon. */
export const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
/** Render an accessible action button. */
export const button = (action,key, glyph, classes = '', only = false) => `<button type="button" class="${classes}" data-action="${action}" ${only ? 'aria-label="'+h(key)+'" title="'+h(key)+'"' : ''}>${glyph ? icon(glyph) : ''}${only ? '' : h(key)}</button>`;
/** Format a date according to planner settings in UTC. */
const formats=new Map();
export function format(date,state,full = false) {
  if (!full && state.dateFormat === 'iso') return date;
  const key=[document.documentElement.lang,full,state.dateFormat].join(':');
  if(!formats.has(key))formats.set(key,new Intl.DateTimeFormat(document.documentElement.lang,{day:'numeric',month:full || state.dateFormat === 'long' ? 'long' : 'short',...(full ? {weekday:'long',year:'numeric'} : {}),timeZone:'UTC'}));
  return formats.get(key).format(new Date(date));
}
/** Format a date interval. */
export const range = (item,state) => format(item.start,state)+(item.end !== item.start ? ' – '+format(item.end,state) : '');
/** Format a planner amount. */
export const money = value => new Intl.NumberFormat(document.documentElement.lang,{style:'currency',currency:document.documentElement.dataset.currency??'EUR'}).format(value);
/** Create a random identifier on secure or plain HTTP static servers. */
export const uid = () => [...crypto.getRandomValues(new Uint8Array(16))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
/** Translate known official calendar labels while preserving local and custom titles. */
export function officialName(name) {
  const key=name.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  return messages.officialNames?.[key] ?? name;
}
