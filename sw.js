importScripts('./media/neon/catalogo.js');

const CACHE = 'serie-personal-v5';
const DEMOS = self.SERIE_NEON.map(([, id]) => './media/neon/' + id + '.webp');
const ASSETS = [
  './index.html', './app.css?v=5', './plan.js', './training.js', './data.js', './app.js?v=5', './manifest.webmanifest',
  './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png', './media/neon/catalogo.js',
  ...DEMOS
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Bound concurrency on mobile while preserving the entire library offline.
    for (let index = 0; index < ASSETS.length; index += 12) {
      await cache.addAll(ASSETS.slice(index, index + 12));
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('serie-') && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(CACHE).then(cache => cache.match('./index.html'))));
  } else {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(event.request)) || fetch(event.request)));
  }
});
