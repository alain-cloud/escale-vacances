import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const root = new URL('../',import.meta.url);
const scope = 'https://escale.example/';
const html = await readFile(new URL('index.html',root),'utf8');
let snapshot='',activated=false;
const listeners = {};
const cached = new Set();
runInNewContext(await readFile(new URL('service-worker.js',root),'utf8'),{
  URL, Request,
  self:{skipWaiting:()=>{activated=true;},registration:{scope},addEventListener:(name,handler)=>{listeners[name]=handler;}},
  caches:{open:async()=>({match:async()=>new Response(snapshot),addAll:async requests=>{
    for (const request of requests) cached.add(request.url);
  }})}
});
let installation;
listeners.install({waitUntil:promise=>{installation=promise;}});
await assert.rejects(installation,/Inconsistent release/);
assert.equal(activated,false);
snapshot=html;
listeners.install({waitUntil:promise=>{installation=promise;}});
await installation;
assert.equal(activated,true);
let navigation;
listeners.fetch({request:{method:'GET',mode:'navigate',url:scope},respondWith:p=>{navigation=p;}});
assert.equal(await (await navigation).text(),html);

const visited = new Set();
async function verify(url) {
  if (visited.has(url.href)) return;
  visited.add(url.href);
  assert(cached.has(url.href),'Absent du cache hors connexion : '+url.pathname+url.search);
  const local = new URL(url.pathname.slice(1),root);
  const content = await readFile(local,'utf8');
  for (const match of content.matchAll(/^import .+? from ['"]([^'"]+)['"]/gm)) await verify(new URL(match[1],url));
}
const index = new URL('index.html',scope);
const entry = html.match(/<script type="module" src="([^"]+)"/)?.[1];
assert(entry,'Point d’entrée JavaScript absent');
await verify(index);
await verify(new URL(entry,index));
for (const url of cached) {
  const relative = new URL(url).pathname.slice(1);
  assert((await readFile(new URL(relative,root))).length>0,'Fichier du cache vide : '+relative);
}
console.log('✓ Ressources et modules du calendrier hors connexion');

const dictionary=async code=>JSON.parse(await readFile(new URL('js/i18n/'+code+'.json',root),'utf8'));
const english=await dictionary('en');
const placeholders=text=>text.match(/\{\w+\}/g)?.sort()??[];
for(const lang of ['fr','es']){
  const messages=await dictionary(lang);
  for(const [key,value] of Object.entries(english)){
    if(typeof value!=='string')continue;
    assert(messages[key],lang+' missing '+key);
    assert.deepEqual(placeholders(messages[key]),placeholders(value),lang+' '+key);
  }
}
console.log('✓ Traductions et paramètres FR, EN et ES');

const {archive,clearArchive,load,save,snapshots}=await import('../js/modules/storage.js');
const memory=new Map();
globalThis.localStorage={
  getItem:key=>memory.get(key)??null,
  setItem:(key,value)=>memory.set(key,value),
  removeItem:key=>memory.delete(key)
};
const base={version:'1.0',year:2027,zone:'C',family:[],vacations:[],holidays:[],schoolHolidays:[],events:[],exclusions:[]};
save(base);
for(let year=2020;year<=2026;year++)archive({...base,year});
assert.deepEqual(snapshots().map(row=>row.plan.year),[2026,2025,2024,2023,2022]);
assert.throws(()=>archive({...base,year:0}));
assert.equal(snapshots().length,5);
clearArchive();
assert.deepEqual(snapshots(),[]);
assert.deepEqual(load(),base);
console.log('✓ Rotation et suppression des copies sans perte du planning actif');

// Both packaged WebViews inject Plugins without the npm registerPlugin helper.
globalThis.Capacitor={isNativePlatform:()=>true,Plugins:{}};
const mobile=await import('../js/modules/mobile.js?native-test');
assert.equal(mobile.native,true);
await assert.rejects(mobile.shareFile('test.json','{}'),/Native export unavailable/);
let written,shared;
globalThis.Capacitor.Plugins={
  Filesystem:{writeFile:async options=>{written=options;return {uri:'file:///cache/'+options.path};}},
  Share:{share:async options=>{shared=options;}}
};
await mobile.shareFile('plan.json','{"title":"Été"}');
assert.equal(written.data,'{"title":"Été"}');
assert.equal(written.encoding,'utf8');
assert.deepEqual(shared.files,['file:///cache/exports/plan.json']);
const bytes=Uint8Array.from({length:18000},(_,i)=>i%256);
await mobile.shareFile('costs.xlsx',new Blob([bytes]));
assert.equal(written.encoding,undefined);
assert.deepEqual(Buffer.from(written.data,'base64'),Buffer.from(bytes));
delete globalThis.Capacitor;
console.log('✓ Démarrage natif sans registerPlugin, partage texte et binaire');
