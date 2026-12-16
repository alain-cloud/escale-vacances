const VERSION = 27;
const CACHE = 'escale-shell-v'+VERSION;
const scope = self.registration.scope;
const index = new URL('index.html',scope).href;
const shell = [
  'index.html','manifest.webmanifest','css/styles.css?v=26',
  'assets/escale.svg?v=14','assets/riviera.webp',
  ...[180,192,512].map(size=>'assets/escale-icon-'+size+'.png'),
  'js/app.js?v='+VERSION,'js/ui.js?v=26','js/components/eventForm.js','js/components/care.js','js/components/privacy.js','js/components/studio.js','js/components/landscape.js','js/components/finance.js','js/components/workspace.js',
  ...['insights','explore','integrations','travel','dashboard','calendar','eventForm','recommendations','settings','timeline'].map(name=>'js/components/'+name+'.js?v=26'),
  ...['worker','care','runPlans','vault','finance','workbook','allowance','rhythm','insights','explore','integrations','annual','dates','holidays','mobile','optimizer','religious','school','storage'].map(name=>'js/modules/'+name+'.js'),
  ...['fr','en','es'].map(lang=>'js/i18n/'+lang+'.json?v=26'),
  ...['evenements','exclusions','ferie-france','vacances-regionales','vacations-zone-c'].map(name=>'data/'+name+'.json')
].map(path=>new URL(path,scope).href);
const assets = new Set(shell);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(shell.map(url=>new Request(url,{cache:'reload'})));
    const html=await (await cache.match(index)).text();
    if(!html.includes('js/app.js?v='+VERSION+'"')) throw Error('Inconsistent release');
    await self.skipWaiting();
  })());
});
self.addEventListener('message',event=>{
  if(event.data==='escale-version') event.source.postMessage({type:'escale-version',version:VERSION});
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys
    .filter(key=>key.startsWith('escale-shell-') && key!==CACHE)
    .map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request = event.request;
  if (request.method!=='GET'||!request.url.startsWith(scope)) return;
  if (request.mode==='navigate') {
    const url = new URL(request.url);
    if (![new URL(scope).pathname,new URL(index).pathname].includes(url.pathname)) return;
    event.respondWith(caches.open(CACHE).then(async cache=> (await cache.match(index)) ?? fetch(request,{cache:'no-store'})));
  } else if (assets.has(request.url)) {
    event.respondWith(caches.open(CACHE).then(async cache=> (await cache.match(request)) ?? fetch(request,{cache:'reload'}).then(async response=>{
      if(response.ok)await cache.put(request,response.clone()).catch(()=>{});
      return response;
    })));
  }
});

self.addEventListener('notificationclick',event=>{
  if(event.notification.tag!=='escale-reminders')return;
  event.notification.close();
  event.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:'window'});
    const target=new URL('#agenda',scope);
    const tab=tabs.find(client=>[target.pathname,new URL(index).pathname].includes(new URL(client.url).pathname));
    if(!tab)return self.clients.openWindow(target.href);
    await tab.focus();
    tab.postMessage('escale-agenda');
  })());
});
