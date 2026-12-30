/* بعد از هر تغییر در فایل‌ها، شمارهٔ نسخه را بالا ببرید */
const CACHE='nafas-tazeh-2';
const CORE=['./','index.html','style.css','quotes.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(async c=>{
  await c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})));
  await Promise.all(['BNazanin.woff2','BNazanin.ttf'].map(f=>c.add(f).catch(()=>{})));
}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('nafas-tazeh-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
});
