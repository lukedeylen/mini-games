/**
 * Mini Games service worker.
 *
 * Gives the web app offline capability and installability. Hand-written (no
 * Workbox dependency) so it stays legible and has zero build-time coupling to
 * the hashed Metro bundle filenames.
 *
 * Strategy:
 *  - App shell (/, manifest, icons) is precached on install.
 *  - Navigations: network-first, falling back to the cached shell (the app is
 *    a single-page app, so every route resolves to the same index.html).
 *  - Same-origin assets (JS/CSS/fonts/images): stale-while-revalidate.
 *  - Cross-origin requests are left untouched.
 *
 * Bump CACHE when you want every client to drop its old cache on next load.
 */
const CACHE = 'mini-games-v1';

const APP_SHELL = [
  '/',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // addAll is all-or-nothing; ignore individual misses so install never fails.
      .then((cache) => Promise.allSettled(APP_SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // leave CDN/analytics/etc. alone

  // Single-page navigations: keep fresh online, fall back to the shell offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put('/', copy));
          return response;
        })
        .catch(() => caches.match('/').then((cached) => cached || caches.match(request)))
    );
    return;
  }

  // Everything else same-origin: serve cache immediately, refresh in background.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
