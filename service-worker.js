const CACHE = 'escale-shell-v8';
const scope = self.registration.scope;
const index = new URL('index.html',scope).href;
const shell = [
  'index.html','manifest.webmanifest','css/styles.css?v=8',
  'assets/escale.svg','assets/corsican-coast.webp',
  ...[180,192,512].map(size=>'assets/escale-icon-'+size+'.png'),
  'js/app.js?v=8','js/ui.js?v=8','js/components/eventForm.js',
  ...['travel','dashboard','calendar','eventForm','recommendations','settings','timeline'].map(name=>'js/components/'+name+'.js?v=8'),
  ...['annual','dates','holidays','mobile','optimizer','religious','school','storage'].map(name=>'js/modules/'+name+'.js'),
  ...['fr','en'].map(lang=>'js/i18n/'+lang+'.json?v=8'),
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
