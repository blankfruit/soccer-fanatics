/* Soccer Fanatics service worker.
   Caches the whole app so it works offline at the pitch.
   Strategy: serve from cache immediately, refresh the cache in the
   background when online, so updates arrive on the next open. */
const CACHE = 'soccer-fanatics-v16';
const ASSETS = [
  './index.html',
  './manifest.json',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  /* the Firebase sign-in code: versioned files that never change, so cache once and keep */
  if (e.request.url.indexOf('https://www.gstatic.com/firebasejs/') === 0) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(resp => {
      if (resp && resp.ok) { const copy = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return resp;
    })));
    return;
  }
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(cached => {
      /* no-cache: always ask the server, so a new version arrives on the very next open */
      const refresh = fetch(e.request.url, { cache: 'no-cache' }).then(resp => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return resp;
      }).catch(() => cached || caches.match('./index.html'));
      return cached || refresh;
    })
  );
});
