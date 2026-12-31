// 앱 화면만 오프라인용으로 담아 둔다(만화·영상은 IndexedDB). 인터넷이 되면 항상 새 버전을 먼저 쓴다.
const V = 'kura-v17';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/zip.js', 'js/store.js', 'js/cloud.js', 'js/dup.js', 'js/series.js', 'js/color.js', 'js/viewer.js', 'js/pair.js', 'js/app.js', 'js/idle.js', 'vendor/qrcode.js', 'vendor/jsQR.js', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kura-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // 브라우저의 HTTP 캐시 때문에 새 파일과 옛 파일이 섞이지 않게 항상 서버에 확인한다.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.open(V).then(c => c.match(e.request, { ignoreSearch: true }))));
});
