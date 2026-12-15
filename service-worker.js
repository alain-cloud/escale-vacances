const CACHE = 'escale-shell-v13';
const scope = self.registration.scope;
const index = new URL('index.html',scope).href;
const shell = [
  'index.html','manifest.webmanifest','css/styles.css?v=13',
  'assets/escale.svg','assets/corsican-coast.webp',
  ...[180,192,512].map(size=>'assets/escale-icon-'+size+'.png'),
  'js/app.js?v=13','js/ui.js?v=13','js/components/eventForm.js',
  ...['explore','integrations','travel','dashboard','calendar','eventForm','recommendations','settings','timeline'].map(name=>'js/components/'+name+'.js?v=13'),
  ...['explore','integrations','annual','dates','holidays','mobile','optimizer','religious','school','storage'].map(name=>'js/modules/'+name+'.js'),
  ...['fr','en'].map(lang=>'js/i18n/'+lang+'.json?v=13'),
  ...['evenements','exclusions','ferie-france','vacances-regionales','vacations-zone-c'].map(name=>'data/'+name+'.json')
].map(path=>new URL(path,scope).href);
const assets = new Set(shell);
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(shell.map(url=>new Request(url,{cache:'reload'})))));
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
    event.respondWith(fetch(request).catch(async ()=> (await caches.open(CACHE)).match(index)));
  } else if (assets.has(request.url)) {
    event.respondWith(caches.open(CACHE).then(async cache=> (await cache.match(request)) ?? fetch(request)));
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
