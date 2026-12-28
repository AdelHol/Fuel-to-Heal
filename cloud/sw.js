// The app opens offline. A new version downloads in the background, then the page reloads (cloud/src.js). The server
// lets browsers cache files for 10 minutes; without ?v= and no-store, old files would be saved as the new version.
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
// Pages from before this change can't reload themselves and don't answer, so the worker reloads them. A URL that
// differs only after # wouldn't reload, hence ?v=.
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
      // Don't wait for the load: the page opens only after activation ends.
      .then((l) => void l.forEach(renew)),
  ),
);
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
