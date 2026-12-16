import {readdirSync,writeFileSync} from 'node:fs'
const files=['./','./index.html','./manifest.webmanifest','./192.png','./180.png','./512.png',...readdirSync('dist/assets').map(x=>'./assets/'+x)]
writeFileSync('dist/.nojekyll','')
writeFileSync('dist/sw.js',`
const prefix=self.registration.scope+'diary-', version=prefix+'${Date.now()}'
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(files)})))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope)) e.respondWith(caches.open(version).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))}
`)
