// Service worker. Версия и список файлов оболочки подставляются при сборке (vite.config.ts, плагин pwa-sw).
//
// Правила:
// - /api/* не перехватываем никогда: вход, сессия и выход всегда идут в сеть, ответы с cookie не кэшируются;
// - переходы по страницам: сеть, при её отсутствии — сохранённая оболочка приложения;
// - /assets/* (имена с хешем): кэш, затем сеть; ленивые чанки (например, PDF) сохраняются при первом использовании.

const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const CACHE = `kp-shell-${VERSION}`;
const scope = self.registration.scope;
const shellUrl = new URL('./', scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((p) => new URL(p, scope).href)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('kp-shell-') && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(shellUrl, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(shellUrl)) || Response.error()),
    );
    return;
  }

  if (url.pathname.includes('/assets/') || PRECACHE.some((p) => new URL(p, scope).href === url.href)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});
