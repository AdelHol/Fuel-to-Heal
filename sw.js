// Aplikace se otevře i bez signálu. Nová verze se stáhne na pozadí a stránka se pak načte znovu sama (cloud/src.js).
// Server dovoluje prohlížeči držet soubory 10 minut. Bez ?v= a no-store by se do nové verze uložily ty staré.
const fresh = async (c, f) => {
  const r = await fetch(`${f}?v=${CACHE}`, { cache: 'no-store' });
  if (!r.ok) throw Error(f);
  return c.put(f, r);
};
const CACHE = '666b2da2d958',
  FILES = ["./","basic.json","foods.json","icon-180.png","icon-192.png","icon-512.png","index.html","js/body.js","js/calendar.js","js/cloud.js","js/config.js","js/core.js","js/en.js","js/figures.js","js/foods.js","js/garmin.js","js/hero.js","js/inbody.js","js/inread.js","js/kt.js","js/lang.js","js/log.js","js/main.js","js/online.js","js/portions.js","js/races.js","js/recovery.js","js/scenes.js","js/sets.js","js/sources.js","js/supps.js","js/target.js","js/theme.js","js/today.js","js/training.js","js/trend.js","manifest.json","style.css","usda.json","vendor/courier-prime-LICENSE.txt","vendor/courier-prime-latin-400-normal.woff2","vendor/courier-prime-latin-700-normal.woff2","vendor/courier-prime-latin-ext-400-normal.woff2","vendor/courier-prime-latin-ext-700-normal.woff2","vendor/zxing.js"];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.all(FILES.map((f) => fresh(c, f))))
      .then(() => self.skipWaiting()),
  ),
);
// Stránka z doby před touhle úpravou se sama načíst neumí a neodpoví, tu načte znovu worker.
// Adresa lišící se jen částí za # by se znovu nenačetla, proto se přidá ?v=.
const again = (url) => {
  const u = new URL(url);
  u.search = '?v=' + CACHE;
  return u.href;
};
const renew = (client) =>
  new Promise((ok) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => ok(true);
    client.postMessage({ version: CACHE }, [ch.port2]);
    setTimeout(ok, 4000, false);
  }).then((knows) => knows || client.navigate(again(client.url)).catch(() => {}));
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x))))
      .then(() => self.clients.claim())
      .then(() => self.clients.matchAll({ type: 'window' }))
      // Na načtení se nečeká: stránka se otevře, až aktivace skončí.
      .then((l) => void l.forEach(renew)),
  ),
);
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
