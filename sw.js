/* Winter Games offline support.
   build.py fills in VERSION and FILES. A new VERSION makes phones fetch the new files once. */
const VERSION = '162b23170bd3';
const FILES = ["./", "icon-180.png", "icon-192.png", "icon-512.png", "img/neon-rush.jpg", "img/powder-run-2.jpg", "img/powder-run-3d.jpg", "img/powder-run.jpg", "img/rink-rumble.jpg", "img/snow-fort.jpg", "index.html", "manifest.webmanifest", "neon-rush/", "powder-run-2/", "powder-run-3d/", "powder-run/", "rink-rumble/", "snow-fort/", "vendor/three.min.js"];
const CACHE = 'winter-games-' + VERSION;
const FONT_CACHE = 'winter-games-fonts';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  /* Google Fonts: serve the saved copy, refresh it in the background. Text falls back to the system font if never saved. */
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(caches.open(FONT_CACHE).then(async cache => {
      const hit = await cache.match(req);
      const fresh = fetch(req).then(res => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; });
      if (hit) { fresh.catch(() => undefined); return hit; }
      return fresh;
    }));
    return;
  }

  if (url.origin !== self.location.origin) return;

  /* Our own files: saved copy first, so games open instantly and offline. */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() => {
      if (req.mode === 'navigate') return caches.match(new URL('./', self.location).href);
      throw new Error('Offline and not cached: ' + url.pathname);
    }))
  );
});
