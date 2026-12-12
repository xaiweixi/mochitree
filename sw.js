const CACHE='mochitree-core-1';
const ROOT = new URL(self.registration.scope).pathname;
const HANDS = ROOT + 'vendor/hands/';
const CORE=[ROOT,HANDS+'hands.js'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const list=await caches.keys();
    await Promise.all(list.filter(x=>x.startsWith('mochitree-core-') && x!==CACHE).map(x=>caches.delete(x)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if (u.origin!==self.location.origin || e.request.method!=='GET') return;
  const path=u.pathname===ROOT+'index.html' ? ROOT : u.pathname;
  if(!CORE.includes(path) && !path.startsWith(HANDS))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(path);
    if(cached)return cached;
    const net=await fetch(path);
    if(net.ok && net.type==='basic')await cache.put(path,net.clone()).catch(()=>{});
    return net;
  })());
});
