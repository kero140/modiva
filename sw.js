/* Modiva service worker.

   What it does, in one line: HTML always comes from the network, images and
   fonts are cached so repeat visits are fast, and nothing else is touched.

   - HTML: network first. If the network is down the visitor gets /offline.html.
     No HTML is ever stored, so a new deploy is always what people see.
   - Images and fonts only: stale-while-revalidate (cached copy first, refreshed
     in the background).
   - Never cached, never intercepted: JS, CSS, JSON, admin, login, checkout,
     payment, anything that is not a GET, anything with an Authorization header,
     and anything on another domain (Firestore, Google, payment).
*/
const CACHE = 'modiva-pwa-v2';
const OFFLINE_URL = '/offline.html';
const MAX_ENTRIES = 150;

const IMG_FONT_RE = /\.(png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf)$/i;

function isPrivate(path) {
  const p = path.toLowerCase();
  return (
    p.startsWith('/mgmt') ||
    p.startsWith('/admin') ||
    p.indexOf('/mgmt-') === 0 ||
    p.startsWith('/api/') ||
    p.startsWith('/auth') ||
    p.startsWith('/login') ||
    p.startsWith('/checkout') ||
    p.startsWith('/payment') ||
    p.startsWith('/.well-known/')
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(OFFLINE_URL).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
});

function trim(cache) {
  return cache.keys().then((keys) => {
    if (keys.length <= MAX_ENTRIES) return;
    return Promise.all(keys.slice(0, keys.length - MAX_ENTRIES).map((k) => cache.delete(k)));
  });
}

function save(request, response) {
  if (!response || !response.ok) return;
  const cc = response.headers.get('cache-control') || '';
  if (/no-store/i.test(cc)) return;
  const copy = response.clone();
  caches
    .open(CACHE)
    .then((cache) => cache.put(request, copy).then(() => trim(cache)))
    .catch(() => {});
}

/* HTML: network first, offline page when the network is gone.
   cache: 'no-store' matters: without it the browser can hand back its own
   stored copy of the page while offline, and that page's JS never loads. */
async function handleNavigation(request) {
  try {
    return await fetch(request, { cache: 'no-store' });
  } catch (e) {
    const cache = await caches.open(CACHE);
    const offline = await cache.match(OFFLINE_URL);
    return offline || Response.error();
  }
}

/* Images and fonts: cached copy now, fresh copy next time. */
async function handleImageFont(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      save(request, response);
      return response;
    })
    .catch(() => null);
  if (cached) return cached;
  const fresh = await network;
  return fresh || Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (isPrivate(url.pathname)) return;
  if (request.headers.get('authorization')) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }
  if (IMG_FONT_RE.test(url.pathname)) {
    event.respondWith(handleImageFont(request));
  }
});
