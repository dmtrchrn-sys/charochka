const cacheName='charochka-185r';
const shell=['./','app.js?v=club185r','app.css?v=club185r','full130-180.png','full130-192.png','full130-512.png','manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('charochka-')&&key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{
  const startup=request.mode==='navigate'||shell.includes(request.url.slice(self.registration.scope.length));
  const controller=new AbortController();
  const timeout=startup?setTimeout(()=>controller.abort(),6500):null;
  try{
   const response=await fetch(new Request(request,{cache:'no-cache',signal:controller.signal}));
   if(startup&&(!response.ok||(request.destination==='script'&&response.headers.get('content-type')?.includes('text/html'))))throw new Error('Startup resource unavailable');
   if(response.ok){try{const cache=await caches.open(cacheName);await cache.put(request,response.clone())}catch{}}
   return response;
  }catch(error){
   const cached=await caches.match(request);
   if(cached)return cached;
   if(request.mode==='navigate'){const fallback=await caches.match('./');if(fallback)return fallback}
   throw error;
  }finally{if(timeout!==null)clearTimeout(timeout)}
 })());
});


