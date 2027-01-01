// 오프라인에서도 열리게 한다. 앱 파일은 인터넷 우선(새 버전 반영), 영상은 저장본 우선.
importScripts('videos.js');
const CACHE = 'workout-v8';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'figure.js', 'videos.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'viewer3d.js', 'vendor/three.module.min.js', 'vendor/RoomEnvironment.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.concat([...new Set(Object.values(self.MODELS))], Object.keys(self.MODELS).map((k) => `models/${k}.jpg`), ['models/m_hero.jpg', 'models/f_hero.jpg']))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('workout-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function video(req) {
  const cache = await caches.open(CACHE);
  let res = await cache.match(req.url);
  if (!res) {
    res = await fetch(req.url);
    if (!res.ok) return res;
    await cache.put(req.url, res.clone());
  }
  const range = req.headers.get('range');
  if (!range) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let start = m[1] ? Number(m[1]) : 0;
  let end = m[2] ? Number(m[2]) : buf.byteLength - 1;
  if (!m[1] && m[2]) { start = buf.byteLength - Number(m[2]); end = buf.byteLength - 1; }
  end = Math.min(end, buf.byteLength - 1);
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'video/mp4',
      'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function fresh(req) {
  const cache = await caches.open(CACHE);
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(req.url, { cache: 'no-cache', signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) await cache.put(req.url, res.clone());
    return res;
  } catch (err) {
    return (await cache.match(req.url, { ignoreSearch: true })) || (await cache.match('index.html')) || Response.error();
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // 큰 파일(영상, 3D 모델, 3D 라이브러리)은 저장본을 먼저 쓴다
  const big = /\.(mp4|bin)$|\/vendor\//.test(url.pathname);
  e.respondWith(big ? video(e.request) : fresh(e.request));
});
