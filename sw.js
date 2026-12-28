// العمل بلا اتصال: آخر نسخة من الصفحة، والنصوص التي فُتحت من قبل. الشبكة أولًا دائمًا حتى لا تظهر نسخة قديمة.
const N='omda-1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(N).then(c=>c.addAll(['./','css/app.css','icon.svg']).catch(()=>{})));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==N).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(e.request.method!=='GET'||u.origin!==location.origin&&!font||u.pathname.startsWith('/api/'))return;
  const put=r=>{if(r.ok||r.type==='opaque'){const c=r.clone();caches.open(N).then(x=>x.put(e.request,c)).catch(()=>{})}return r};
  if(font||/^\/v\/[0-9a-f]{40}\//.test(u.pathname))return e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(put)));
  e.respondWith(Promise.race([fetch(e.request),new Promise((_,j)=>setTimeout(j,9000))]).then(put).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||(e.request.mode==='navigate'?caches.match('./'):null)||fetch(e.request))))});
