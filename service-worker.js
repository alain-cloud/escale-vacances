const VERSION = 47;
const CACHE = 'escale-shell-v'+VERSION;
const scope = self.registration.scope;
const index = new URL('index.html',scope).href;
const shell = [
  'js/components/travel37.js','js/components/security38.js','js/components/coach39.js',
  'js/modules/expedition.js','js/modules/network39.js','js/modules/restore38.js','js/modules/advisor39.js','js/modules/worker39.js',
  'js/components/deck36.js','js/components/family36.js','js/components/panels36.js','js/components/qr36.js',
  'js/modules/suggestions36.js','js/modules/worker36.js','js/modules/smart36.js','assets/riviera.avif',
  'js/components/hub33.js','js/components/explorer33.js','js/components/wallet33.js','js/components/globe33.js',
  'js/modules/planner33.js','js/modules/worker33.js','data/destinations.json',
  'js/components/compass.js','js/modules/compass.js','data/world.json','js/components/design.js','js/components/localMedia.js','js/components/lab.js','js/components/kit.js',
  'js/modules/routes.js','js/modules/routesWorker.js','js/modules/tripKit.js',
  'assets/escale-blue.png','favicon.ico','apple-touch-icon.png',
  'index.html','manifest.webmanifest','css/styles.min.css?v=47',
  'assets/escale.svg?v=14','assets/riviera.webp',
  ...[180,192,512].map(size=>'assets/escale-icon-'+size+'.png'),
  'js/components/calendar.js?v=46','js/app.min.js?v='+VERSION,'js/ui.js?v=31','js/components/eventForm.js','js/components/care.js','js/components/privacy.js','js/components/studio.js?v=46','js/components/landscape.js','js/components/finance.js','js/components/workspace.js',
  ...['insights','explore','integrations','travel','dashboard','eventForm','recommendations','settings','timeline'].map(name=>'js/components/'+name+'.js?v=31'),
  ...['worker','care','runPlans','vault','finance','workbook','allowance','rhythm','insights','explore','integrations','annual','dates','holidays','mobile','optimizer','religious','school','storage'].map(name=>'js/modules/'+name+'.js'),
  ...['fr','en','es'].map(lang=>'js/i18n/'+lang+'.json?v=31'),
  ...['evenements','exclusions','ferie-france','vacances-regionales','vacations-zone-c'].map(name=>'data/'+name+'.json')
].map(path=>new URL(path,scope).href);
const assets = new Set(shell);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(shell.map(url=>new Request(url,{cache:'no-cache'})));
    const html=await (await cache.match(index)).text();
    if(!html.includes('js/app.min.js?v='+VERSION+'"')) throw Error('Inconsistent release');
    await self.skipWaiting();
  })());
});
self.addEventListener('message',event=>{
  if(event.data==='escale-version') event.source.postMessage({type:'escale-version',version:VERSION});
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys
    .filter(key=>(key.startsWith('escale-shell-') && key!==CACHE)||(key.startsWith('escale-ocr-')&&key!=='escale-ocr-v6'))
    .map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request = event.request;
  if (request.method!=='GET'||!request.url.startsWith(scope)) return;
  if (request.mode==='navigate') {
    const url = new URL(request.url);
    const previousGuide = ['vacances-scolaires-2026-2027','ponts-jours-feries-2027']
      .find(slug => url.pathname === new URL('guides/'+slug+'.html',scope).pathname);
    if (previousGuide) {
      event.respondWith(Response.redirect(new URL('#'+previousGuide,scope).href, 301));
      return;
    }
    if (![new URL(scope).pathname,new URL(index).pathname].includes(url.pathname)) return;
    event.respondWith(caches.open(CACHE).then(async cache=> (await cache.match(index)) ?? fetch(request,{cache:'no-store'})));
  } else if (request.url.startsWith(new URL('assets/ocr/',scope).href)&&!new URL(request.url).search) {
    // Large OCR resources load only after an explicit scan.
    event.respondWith(caches.open('escale-ocr-v6').then(async cache=>{
      const cached=await cache.match(request);
      if(cached)return cached;
      const response=await fetch(request);
      if(response.ok)await cache.put(request,response.clone()).catch(()=>{});
      return response;
    }));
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
