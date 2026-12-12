// Cache the scene and hand controller for repeat visits, but refresh HTML when online.
const CACHE='mochitree-core-3-effects';
const ROOT = new URL(self.registration.scope).pathname;
const HANDS = ROOT + 'vendor/hands/';
const CORE=[ROOT,HANDS+'hands.js'];
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(CORE.map(path=>new Request(path,{cache:'reload'})));
    await self.skipWaiting();
  })());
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
  const isPage=[ROOT, ROOT+'index.html', ROOT+'music.html'].includes(u.pathname);
  if(!isPage && !u.pathname.startsWith(HANDS))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const path=isPage ? ROOT : u.pathname;
    const cached=await cache.match(path);
    if(cached && !isPage)return cached;
    const controller=new AbortController();
    const timer=cached ? setTimeout(()=>controller.abort(),3200) : null;
    try {
      const net=await fetch(u.href,{cache:'no-cache',signal:controller.signal});
      if(net.ok && net.type==='basic' && (!isPage || (net.headers.get('content-type')||'').includes('text/html'))) {
        await cache.put(path,net.clone()).catch(()=>{});
        return net;
      }
      return cached || net;
    } catch(err) {
      if(cached)return cached;
      throw err;
    } finally {
      if(timer)clearTimeout(timer);
    }
  })());
});
