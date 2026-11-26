// SINVERSE DOOMSDAY Service Worker — User-scoped offline festival pass & itinerary ONLY.
// Security invariant: NEVER caches /admin/*, /api/webhooks/*, /api/e2e/*, or payment secrets.

const OFFLINE_CACHE = 'sinverse-user-offline-v1';
const ALLOWED_OFFLINE_PATH = '/api/dashboard/offline-snapshot';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_USER_CACHE') {
    event.waitUntil(caches.delete(OFFLINE_CACHE));
  }
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;

  // Hard boundary: never intercept or cache admin, scanner, webhook, or payment routes
  if (
    url.pathname.startsWith('/admin') ||
    url.pathname.startsWith('/api/webhooks') ||
    url.pathname.startsWith('/api/cron') ||
    url.pathname.startsWith('/checkout')
  ) {
    return;
  }

  if (url.pathname === ALLOWED_OFFLINE_PATH) {
    event.respondWith(
      fetch(event.request)
        .then(async (networkResponse) => {
          if (networkResponse.ok) {
            const cache = await caches.open(OFFLINE_CACHE);
            await cache.put(ALLOWED_OFFLINE_PATH, networkResponse.clone());
          } else if (networkResponse.status === 401) {
            await caches.delete(OFFLINE_CACHE);
          }
          return networkResponse;
        })
        .catch(async () => {
          const cache = await caches.open(OFFLINE_CACHE);
          const cached = await cache.match(ALLOWED_OFFLINE_PATH);
          if (cached) return cached;
          return new Response(
            JSON.stringify({ error: 'offline_no_cached_pass' }),
            { status: 503, headers: { 'Content-Type': 'application/json' } },
          );
        }),
    );
  }
});
