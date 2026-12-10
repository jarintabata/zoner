// Offline support. The page, script, styles and manifest are fetched fresh when
// online (so updates, including a new home-screen icon, show up immediately) and
// fall back to the cache when offline. Icons are served from cache.
const CACHE = 'zoner-v9';
const ASSETS = [
  './', './index.html', './styles.css', './app.js', './manifest.webmanifest',
  './icons/drop.svg', './icons/drop-192.png', './icons/drop-512.png', './icons/drop-180.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const isIcon = new URL(e.request.url).pathname.includes('/icons/');
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (isIcon && hit) return hit;
    try {
      const res = await fetch(e.request, { cache: 'no-cache' });
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    } catch {
      return hit || (e.request.mode === 'navigate' ? cache.match('./index.html') : Response.error());
    }
  }));
});
