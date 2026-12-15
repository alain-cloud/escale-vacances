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
