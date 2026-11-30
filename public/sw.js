import { renderMissingPath } from './routes.js';

const cachePrefix = 'forgotten-exchange-';
const cacheName = cachePrefix + 'v7';
const pages = new Set(['/', '/prints/', '/logbook/', '/credits/']);
const shell = [
  ...pages, '/404.html', '/favicon.svg',
  '/style.css', '/room.css', '/controls.css', '/depth.css', '/instruments.css', '/desk.css', '/lights.css',
  '/bg/bg.css', '/pages.css', '/exchange.js', '/routes.js', '/photograph.js', '/sound.js', '/rope.js',
  '/controls.js', '/depth.js', '/instruments.js', '/desk.js', '/locale.js', '/bg/bg.js', '/destination.js',
  '/destination-depth.js', '/guestbook.js', '/note-presets.js', '/sw-register.js', '/help.js', '/intro.js', '/intro.css', '/shortcuts.js', '/practical.css', '/missed.js', '/favicon.ico',
  '/fonts/cormorant-garamond-latin.woff2', '/fonts/ibm-plex-mono-latin.woff2', '/fonts/caveat-latin.woff2',
  '/materials/dark-wood.webp', '/materials/wood-table-worn.webp', '/materials/brass.svg',
  '/materials/paper.svg', '/materials/walnut.svg', '/prints/photos/home.jpg',
  '/bg/assets/wallpaper-tile.svg', '/bg/assets/night-skyline.svg', '/bg/assets/figure.svg',
  '/icons/volume-x.svg', '/icons/volume-2.svg',
];
const cachedAssets = new Set(shell);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shell)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function offlineNavigation(url) {
  const cache = await caches.open(cacheName);
  const canonical = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
  if (pages.has(canonical)) {
    const page = await cache.match(canonical);
    if (page) return page;
  }
  const fallback = await cache.match('/404.html');
  if (!fallback) return Response.error();
  const source = (await fallback.text()).replace('id="offline-note" hidden', 'id="offline-note"');
  return new Response(renderMissingPath(source, url.pathname), {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || /^\/api(?:\/|$)/.test(url.pathname)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => offlineNavigation(url)));
  } else if (!url.search && (cachedAssets.has(url.pathname) || url.pathname.startsWith('/prints/photos/'))) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(request);
        if (response.ok && url.pathname.startsWith('/prints/photos/')) {
          await cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch {
        return (await cache.match(request)) ?? Response.error();
      }
    })());
  }
});
