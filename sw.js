const cacheName='charochka-180i';
const shell=['./','app.js?v=club180i','app.css?v=club180i','full130-180.png','full130-192.png','full130-512.png','manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('charochka-')&&key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{
  try{
   const response=await fetch(new Request(request,{cache:'no-cache'}));
   if(response.ok){try{const cache=await caches.open(cacheName);await cache.put(request,response.clone())}catch{}}
   return response;
  }catch(error){
   const cached=await caches.match(request);
   if(cached)return cached;
   if(request.mode==='navigate'){const fallback=await caches.match('./');if(fallback)return fallback}
   throw error;
  }
 })());
});


