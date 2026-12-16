import {readdirSync,writeFileSync} from 'node:fs'
const files=['./','./index.html','./manifest.webmanifest','./192.png','./180.png','./512.png',...readdirSync('dist/assets').map(x=>'./assets/'+x)]
writeFileSync('dist/.nojekyll','')
writeFileSync('dist/sw.js',`
const prefix=self.registration.scope+'diary-', version=prefix+'${Date.now()}'
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(files)})))})
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))})
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 const url=new URL(e.request.url)
 const fresh=url.pathname.endsWith('/')||url.pathname.endsWith('index.html')||url.pathname.endsWith('sw.js')||e.request.mode==='navigate'
 if(fresh){
  e.respondWith(fetch(e.request).then(r=>{if(r&&r.ok){const copy=r.clone();caches.open(version).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.open(version).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||c.match('./')))))
 }else{
  e.respondWith(caches.open(version).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))
 }
})
`)
