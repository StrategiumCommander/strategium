
const CACHE = 'strategium-v8.12-1';
const ROOT = self.registration.scope;
const INDEX = new URL('index.html', ROOT).href;

const ASSETS = [
  INDEX,
  new URL('manifest.webmanifest', ROOT).href,
  new URL('icon-192.png', ROOT).href,
  new URL('icon-512.png', ROOT).href
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);

    await cache.addAll(
      ASSETS.map(url =>
        new Request(url, { cache: 'reload' })
      )
    );

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== 'GET' ||
    !url.href.startsWith(ROOT)
  ) return;

  const isApp = [
    new URL(ROOT).pathname,
    new URL(INDEX).pathname
  ].includes(url.pathname);

  if (request.mode === 'navigate' && isApp) {
    event.respondWith((async () => {
      const controller = new AbortController();

      const timeout = setTimeout(
        () => controller.abort(), 5000
      );

      try {
        const response = await fetch(request, {
          cache: 'no-store',
          signal: controller.signal
        });

        if (response.ok) {
          clearTimeout(timeout);

          try {
            const cache = await caches.open(CACHE);
            await cache.put(INDEX, response.clone());
          } catch (error) {
            console.warn('Cache update failed', error);
          }

          return response;
        }
      } catch (error) {
        console.warn('Using offline fallback', error);
      } finally {
        clearTimeout(timeout);
      }

      const cache = await caches.open(CACHE);

      return await cache.match(INDEX) ||
        await caches.match(INDEX) ||
        new Response(
          'Strategium is unavailable. Please reconnect.',
          {
            status: 503,
            headers: {
              'Content-Type': 'text/plain'
            }
          }
        );
    })());

    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(request) || fetch(request);
  })());
});
