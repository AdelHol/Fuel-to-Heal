// Aplikace se otevře i bez signálu. Nová verze se stáhne na pozadí a naběhne při dalším otevření.
const CACHE = 'f6e84d4a8309',
  FILES = ["./","basic.json","foods.json","icon-180.png","icon-192.png","icon-512.png","index.html","js/body.js","js/calendar.js","js/cloud.js","js/config.js","js/core.js","js/en.js","js/figures.js","js/foods.js","js/garmin.js","js/hero.js","js/inbody.js","js/inread.js","js/kt.js","js/lang.js","js/log.js","js/main.js","js/online.js","js/portions.js","js/recovery.js","js/scenes.js","js/sets.js","js/sources.js","js/supps.js","js/target.js","js/theme.js","js/today.js","js/training.js","js/trend.js","manifest.json","style.css","usda.json","vendor/courier-prime-LICENSE.txt","vendor/courier-prime-latin-400-normal.woff2","vendor/courier-prime-latin-700-normal.woff2","vendor/courier-prime-latin-ext-400-normal.woff2","vendor/courier-prime-latin-ext-700-normal.woff2","vendor/zxing.js"];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x))))
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
