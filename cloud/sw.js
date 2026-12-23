// Aplikace se otevře i bez signálu. Nová verze se stáhne na pozadí a stránka se pak načte znovu sama (cloud/src.js).
// Server dovoluje prohlížeči držet soubory 10 minut. Bez ?v= a no-store by se do nové verze uložily ty staré.
const fresh = async (c, f) => {
  const r = await fetch(`${f}?v=${CACHE}`, { cache: 'no-store' });
  if (!r.ok) throw Error(f);
  return c.put(f, r);
};
const CACHE = '__VERSION__',
  FILES = __FILES__;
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
