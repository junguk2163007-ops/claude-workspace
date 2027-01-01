// 연결되면 새 파일, 끊기면 저장해 둔 파일
const CACHE = 'apphub-v2';
const FILES = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
  ...'spark wiki substation manual diag study exam tempo rows note vee plate dumbbell train goal village cashflow bible quote wave kura pool frame veil crown briefcase clapper prompt cat'.split(' ').map(k => 'icons/app/' + k + '.webp')];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 같은 주소를 쓰는 다른 앱의 캐시는 건드리지 않는다
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('apphub-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
