
const CACHE = 'strategium-v8.8-2';
const ROOT = self.registration.scope;
const INDEX = new URL('index.html', ROOT).href;

const ASSETS = [
  INDEX,
  new URL('manifest.webmanifest', ROOT).href,
  new URL('icon-192.png', ROOT).href,
  new URL('icon-512.png', ROOT).href
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(
        ASSETS.map(url =>
          new Request(url, { cache: 'reload' })
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key =>
          key.startsWith('strategium-') &&
          key !== CACHE
        ).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' ||
      !url.href.startsWith(ROOT)) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);

      try {
        const response = await fetch(request, {
          cache: 'no-store'
        });

        if (response.ok) {
          if (
            url.pathname === new URL(ROOT).pathname ||
            url.pathname === new URL(INDEX).pathname
          ) {
            try {
              await cache.put(INDEX, response.clone());
            } catch (error) {
              console.warn('Cache update failed', error);
            }
          }

          return response;
        }
      } catch (error) {
        console.warn('Network unavailable', error);
      }

      return await cache.match(INDEX) ||
        new Response(
          'Strategium is temporarily unavailable. Please reconnect and try again.',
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

  event.respondWith(
    caches.open(CACHE).then(async cache =>
      await cache.match(request) || fetch(request)
    )
  );
});
