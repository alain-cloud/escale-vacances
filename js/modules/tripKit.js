import { valid } from './dates.js';
import { round } from './allowance.js';
import { fuel, categories, settle, currencies } from './finance.js';
export const amounts = [...categories, 'distance', 'litres29', 'gas29', 'tolls', 'parking'];
const cash = (x) => Number.isFinite(x) && x >= 0 && x <= 1e9;
const text = (x) => typeof x === 'string' && x.length <= 250;
export const validImage = (x) =>
  typeof x === 'string' && x.length <= 3e6 && /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(x);
export function validKit(k) {
  return (
    k &&
    Array.isArray(k.places) &&
    k.places.every(
      (x) =>
        text(x.destination) &&
        amounts.every((a) => cash(x[a])) &&
        /^[A-Z]{2}$/.test(x.country) &&
        ['sea', 'snow', 'city'].includes(x.style29) &&
        typeof x.star === 'boolean' &&
        typeof x.visited === 'boolean',
    ) &&
    Array.isArray(k.docs) &&
    k.docs.every(
      (d) =>
        text(d.name) &&
        valid(d.until) &&
        typeof d.box?.ciphertext === 'string' &&
        d.box.escale === 'backup-1',
    ) &&
    Array.isArray(k.journals) &&
    k.journals.every(
      (j) =>
        typeof j.id === 'string' &&
        j.photos.every(validImage) &&
        j.tasks.every((x) => text(x.label) && typeof x.done === 'boolean') &&
        j.ledger.every((x) => text(x.payer) && text(x.name) && cash(x.amount) && (x.fee37===undefined||cash(x.fee37)) && (x.cash37===undefined||typeof x.cash37==='boolean') && (x.date==null||valid(x.date)) && (x.category==null||categories.includes(x.category)) && (x.currency==null||(currencies.includes(x.currency)&&cash(x.original)&&cash(x.rate)&&x.rate>0))) &&
        j.days.every((x) => valid(x.date) && text(x.name) && typeof x.done === 'boolean'),
    )
  );
}
export function estimate(p) {
  const budget = Object.fromEntries(categories.map((k) => [k, p[k]]));
  budget.transport = round(budget.transport + fuel(p.distance, p.litres29, p.gas29) + p.tolls + p.parking);
  return { budget, total: round(Object.values(budget).reduce((a, b) => a + b, 0)) };
}
export function distance(points) {
  const rad = (n) => (n * Math.PI) / 180;
  const [a, b, c, d] = points;
  if (
    !points.every(Number.isFinite) ||
    Math.max(Math.abs(a), Math.abs(c)) > 90 ||
    Math.max(Math.abs(b), Math.abs(d)) > 180
  )
    throw Error();
  return Math.round(
    12742 *
      Math.asin(
        Math.min(
          1,
          Math.sqrt(
            Math.sin(rad(c - a) / 2) ** 2 +
              Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2,
          ),
        ),
      ),
  );
}
export function csvRows(source) {
  const lines = source
    .trim()
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/);
  const sep = lines[0].includes(';') ? ';' : ',';
  if (lines.length > 2001) throw Error();
  const values = lines.map((line) => {
    let quote = false,
      part = '',
      cols = [];
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && quote && line[i + 1] === '"') {
        part += ch;
        i++;
      } else if (ch === '"') quote = !quote;
      else if (ch === sep && !quote) {
        cols.push(part.trim());
        part = '';
      } else part += ch;
    }
    cols.push(part.trim());
    if (quote || cols.length !== 3) throw Error();
    return cols;
  });
  if (/^(amount|montant|importe)$/i.test(values[0][2])) values.shift();
  if (!values.length) throw Error();
  return values.map(([payer, name, sum]) => {
    const amount = Number(sum.replace(',', '.'));
    if (!name || !payer || !text(name) || !text(payer) || !sum || !cash(amount)) throw Error();
    return { payer, name, amount: round(amount) };
  });
}
export function split(ledger, names) {
  const paid = new Map(names.map((name) => [name, 0]));
  for (const entry of ledger) paid.set(entry.payer, (paid.get(entry.payer) ?? 0) + entry.amount);
  return settle([...paid].map(([name, value]) => ({ name, shares: 1, deposit: 0, paid: round(value) })));
}
export function receiptTotal(text) {
  const rows = text.split('\n').reverse();
  for (const line of [
    ...rows.filter((s) => /total|payer|amount|due/i.test(s) && !/sub|sous/i.test(s)),
    ...rows,
  ]) {
    const match = line.match(/\d+[.,]\d{2}\b/g)?.at(-1);
    if (match) return Number(match.replace(',', '.'));
  }
  return null;
}

export function receiptDetails(text){
 const raw=text.match(/\b(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4})\b/)?.[0];
 let date='';
 if(raw){
  const [a,b,c]=raw.split(/[-/.]/);
  const candidate=[...(a.length===4?[a,b,c]:[c,b,a])].map(x=>x.padStart(2,'0')).join('-');
  if(valid(candidate))date=candidate;
 }
 const code=text.toUpperCase().match(/\b(EUR|USD|GBP|CAD|CHF|MAD|TND|JPY|AUD)\b/)?.[1]??(text.includes('€')?'EUR':text.includes('£')?'GBP':'');
 const merchant=text.split(/\r?\n/).map(x=>x.trim()).find(x=>/\p{L}{3}/u.test(x)&&!/receipt|ticket|facture|total|amount|tax|tva|invoice|montant|www\.|https?:|@/i.test(x))?.slice(0,100)??'';
 return {merchant,date,code,amount:receiptTotal(text.replace(/(\d)[ .,'’](?=\d{3}[.,]\d{2}\b)/g,'$1'))};
}
