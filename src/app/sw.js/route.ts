import { NextResponse } from 'next/server';
import { APP_VERSION } from '@/lib/app-version';

export async function GET() {
  const ver = APP_VERSION;

  const script = `const CACHE_NAME = 'bhikmanga-pwa-${ver}';
const APP_SHELL = [
  '/',
  '/pwa-192.png?v=${ver}',
  '/pwa-512.png?v=${ver}',
  '/logo.jpg?v=${ver}',
  '/apple-touch-icon.png?v=${ver}',
  '/favicon.ico?v=${ver}',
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
      .then(async () => {
        const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of allClients) {
          client.postMessage({ type: 'BHIKMANGA_SW_UPDATED', version: '${ver}' });
        }
      })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache protected book streams, API endpoints, or SW itself
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/sw.js'
  ) {
    return;
  }

  // Manifest, app icons, logo & favicons: ALWAYS network-first so new name/logo apply immediately
  if (
    url.pathname === '/manifest.webmanifest' ||
    url.pathname.startsWith('/pwa-') ||
    url.pathname.startsWith('/apple-') ||
    url.pathname === '/icon.png' ||
    url.pathname === '/favicon.ico' ||
    url.pathname === '/logo.jpg'
  ) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-cache' }))
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Immutable hashed Next.js assets & PDF worker: cache-first
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname === '/pdf.worker.min.mjs'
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
`;

  return new NextResponse(script, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'Service-Worker-Allowed': '/',
    },
  });
}
