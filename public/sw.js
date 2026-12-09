const CACHE_NAME = 'bhikmanga-pwa-v4';
const APP_SHELL = [
  '/',
  '/pwa-192.png?v=4',
  '/pwa-512.png?v=4',
  '/logo.jpg?v=4',
  '/apple-touch-icon.png?v=4',
  '/favicon.ico?v=4',
  '/pdf.worker.min.mjs',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache protected book byte streams or API mutations
  if (url.pathname.startsWith('/api/read/') || url.pathname.startsWith('/api/request-book')) {
    return;
  }

  // Static Next.js assets & worker: cache-first
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname === '/pdf.worker.min.mjs' ||
    url.pathname.startsWith('/pwa-') ||
    url.pathname === '/logo.jpg'
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {});
            }
            return res;
          })
      )
    );
    return;
  }

  // HTML / page navigations: network-first with cache fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(request).then((c) => c || caches.match('/')))
    );
  }
});
