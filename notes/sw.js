const V='my-notes-v14';
const FILES=['./','index.html','manifest.webmanifest','firebase-config.js','vendor/jszip.min.js','vendor/marked.min.js','vendor/purify.min.js','vendor/firebase-app-compat.js','vendor/firebase-auth-compat.js','vendor/firebase-firestore-compat.js','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/favicon-32.png'];
// 앱 파일은 네트워크 우선(새 버전 바로 반영), 오프라인일 때만 저장해 둔 사본을 씀
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 const ks=await caches.keys();await Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)));await self.clients.claim();
 const cs=await self.clients.matchAll({type:'window'});
 for(const c of cs){if(c.focused){c.postMessage('reload')}else{try{await c.navigate(c.url)}catch(err){}}}
})())});
const fresh=req=>fetch(req,{cache:'no-cache'}).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(req,cp))}return res});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin||u.pathname.endsWith('/version.json'))return;
 const isVendor=u.pathname.includes('/vendor/')||u.pathname.includes('/icons/')||u.pathname.includes('/bg/');
 if(isVendor){e.respondWith(caches.match(r,{ignoreSearch:true}).then(c=>c||fresh(r)));return}
 e.respondWith((async()=>{
  const net=fresh(r);
  const timeout=new Promise(res=>setTimeout(()=>res(null),4000));
  try{const res=await Promise.race([net,timeout]);if(res)return res}catch(err){}
  const c=await caches.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await caches.match('index.html'):null);
  if(c)return c;return net;
 })())});
