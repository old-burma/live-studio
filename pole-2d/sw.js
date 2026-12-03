// pole-2d service worker — PWA install support WITHOUT ever trapping a
// LIVE user on stale code:
//   - index.html / navigations: NETWORK-FIRST (fresh build always wins;
//     the cache is only an offline fallback).
//   - icons / announce.mp3 / manifest: cache-first (immutable statics).
// Versioned cache: bump CACHE on any static-asset change; activation
// deletes every older cache, then skipWaiting + clients.claim take over.
const CACHE = 'pole2d-v2';
const INDEX_URL = new URL('./index.html', self.registration.scope).href;
const STATIC = ['./icon-192.png', './icon-512.png', './icon-180.png', './announce.mp3', './manifest.json']
  .map(p => new URL(p, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(STATIC))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (isPage) {
    // NETWORK-FIRST: the live page is fetched fresh whenever possible.
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(INDEX_URL, copy));
          return res;
        })
        .catch(() => caches.match(INDEX_URL).then(hit => hit || new Response('offline', { status: 503, statusText: 'Offline' })))
    );
    return;
  }
  if (url.origin === self.location.origin) {
    // Cache-first for same-origin statics (icons, announce.mp3, manifest).
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, copy));
        return res;
      }))
    );
  }
  // Cross-origin requests (fonts, relay, speak API) pass through untouched.
});
