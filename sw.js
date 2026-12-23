const cacheName='charochka-038'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','app.js?v=club038','app.css?v=club038','icon.svg','manifest.webmanifest'])))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))}
