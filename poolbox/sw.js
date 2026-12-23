// 앱 화면만 담아 둔다. 저장소의 파일은 담지 않는다.
const V = 'poolbox-v6';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'setup-b2.ps1', 'js/s3.js', 'js/zip.js', 'js/pair.js', 'js/thumbs.js', 'js/app.js', 'vendor/qrcode.js', 'vendor/jsQR.js', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('poolbox-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // 인터넷이 되면 새 것을, 안 되면 담아 둔 것을 쓴다.
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
