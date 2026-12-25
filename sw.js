// Keep only Fretline's own public files. Never intercept other GitHub Pages projects.
const prefix = 'fretline-static-';
const name = prefix + 'v2';
const root = self.registration.scope;
const files = ['./', 'manifest.webmanifest', 'apple-touch-icon.png', 'fretline-192.png', 'fretline-512.png']
  .map(file => new URL(file, root).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(name);
    await cache.addAll(files.map(path => new Request(path, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== name);
    await Promise.all(old.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const path = url.href === root + 'index.html' ? root : url.href;
  if (!files.includes(path)) return;
  // Use the current version online and fall back to the last good copy offline.
  event.respondWith((async () => {
    const cache = await caches.open(name).catch(() => null);
    try {
      const response = await fetch(request);
      if (cache && response.ok && !response.redirected && response.status === 200) {
        await cache.put(path, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      const cached = cache && await cache.match(path);
      if (cached) return cached;
      throw error;
    }
  })());
});
