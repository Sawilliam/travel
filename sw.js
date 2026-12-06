// 輕井澤滑雪行 Service Worker
// 策略：同源請求走「網路優先、離線時回退快取」，確保線上一定拿到最新版，
//       離線時仍能開啟 App 外殼。跨來源（CDN / Firebase）一律直接走網路。
const CACHE = 'karuizawa-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/karuizawa',
  '/karuizawa.html',
  '/karuizawa.jpg',
  '/manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(ASSETS.map((url) => cache.add(url).catch(() => {})))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // CDN / Firebase 直接走網路

  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => cached || caches.match('/karuizawa') || caches.match('/'))
      )
  );
});
