
const CACHE = 'strategium-v8.9-1';
const ROOT = self.registration.scope;
const INDEX = new URL('index.html', ROOT).href;
const ASSETS = [INDEX, ...['manifest.webmanifest','icon-192.png','icon-512.png'].map(x => new URL(x, ROOT).href)];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(url => new Request(url,{cache:'reload'})))));
});

self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('strategium-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(ROOT)) return;
  const url = new URL(request.url);

  if (request.mode === 'navigate' && [new URL(ROOT).pathname,new URL(INDEX).pathname].includes(url.pathname)) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const cached = await cache.match(INDEX);
      if (cached) return cached;
      try { return await fetch(request); } catch { return new Response('Strategium is unavailable. Reconnect and try again.',{status:503,headers:{'Content-Type':'text/plain'}}); }
    }));
  } else {
    event.respondWith(caches.open(CACHE).then(async cache => await cache.match(request) || fetch(request)));
  }
});
