// Separate repository subpaths can share the same GitHub Pages origin.
const prefix = 'bencaoxin:' + self.registration.scope + ':';
const version = prefix + '0.1.0-2';
const files = [
  './',
  './index.html',
  './manifest.webmanifest',
  './garden.css',
  './js/plants.js',
  './js/garden.js',
  './js/art.js',
  './js/scene.js',
  './js/main.js',
  './assets/pet-192.png',
  './assets/pet-512.png',
  './assets/pet-maskable.png',
];
const shell = new Set(files.map((file) => new URL(file, self.registration.scope).href));
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(files))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== version) await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (r.mode === 'navigate') u.search = '';
  if (!shell.has(u.href)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(version);
      try {
        const live = await fetch(r);
        if (live.ok) {
          await cache.put(u.href, live.clone());
          return live;
        }
        return (await cache.match(u.href)) || live;
      } catch {
        return (await cache.match(u.href)) || Response.error();
      }
    })(),
  );
});
