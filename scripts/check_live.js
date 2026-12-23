// Denní kontrola živé aplikace: jen čte, nic nezapisuje a nepotřebuje žádné heslo.
const fs = require('fs'),
  path = require('path');
const URL_ = 'https://adelhol.github.io/Fuel-to-Heal/',
  cfg = fs.readFileSync(path.join(__dirname, '../cloud/config.js'), 'utf8'),
  field = (k) => cfg.match(new RegExp(k + ": '([^']+)'"))[1],
  key = field('apiKey'),
  project = field('projectId'),
  UA = { headers: { 'user-agent': 'FoodDiary/1.0' } };
const get = async (u, o = {}) => {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { ...o, signal: AbortSignal.timeout(20000) });
      if (r.status < 500) return r;
      last = Error('stav ' + r.status);
    } catch (e) {
      last = e;
    }
    await new Promise((ok) => setTimeout(ok, 15000));
  }
  throw last;
};
const must = (ok, text) => {
  if (!ok) throw Error(text);
};
const CHECKS = {
  'Aplikace se načte': async () => {
    const r = await get(URL_),
      t = await r.text();
    must(r.ok && t.includes('Doplnit výdej'), 'stav ' + r.status);
    must(t.includes('Content-Security-Policy'), 'chybí seznam povolených serverů');
  },
  'Soubory aplikace jsou celé': async () => {
    const sw = await (await get(URL_ + 'sw.js')).text(),
      files = JSON.parse(sw.match(/FILES = (\[.*?\]);/s)[1]);
    files.push('vendor/pdf.min.js', 'vendor/ocr/worker.min.js', 'vendor/ocr/ces.traineddata.gz');
    for (const f of files) must((await get(URL_ + f, { method: 'HEAD' })).ok, 'chybí ' + f);
  },
  'Data nejdou přečíst bez přihlášení': async () => {
    for (const p of ['data/users/x/lists/meals', 'data', 'test']) {
      const r = await get(
        `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${p}?key=${key}`,
      );
      must(r.status === 403, `${p}: stav ${r.status}`);
    }
  },
  'Přihlašování odpovídá': async () => {
    const r = await get('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + key, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    must(/MISSING_|INVALID_/.test(await r.text()), 'stav ' + r.status);
  },
  'Hledání potravin': async () => {
    const r = await get('https://search.openfoodfacts.org/search?q=tvaroh&page_size=2', UA);
    must((await r.json()).hits?.length, 'žádný výsledek');
  },
  'Čárový kód': async () => {
    const r = await get('https://world.openfoodfacts.org/api/v2/product/3017620422003.json?fields=product_name', UA);
    must((await r.json()).product?.product_name, 'výrobek nenalezen');
  },
  Počasí: async () => {
    const r = await get(
      'https://api.open-meteo.com/v1/forecast?latitude=50&longitude=14&daily=temperature_2m_max&timezone=auto',
    );
    must((await r.json()).daily?.time?.length, 'žádná předpověď');
  },
};
(async () => {
  let bad = 0;
  for (const [name, f] of Object.entries(CHECKS))
    await f().then(
      () => console.log('OK     ' + name),
      (e) => (bad++, console.log('CHYBA  ' + name + ': ' + e.message)),
    );
  process.exit(bad ? 1 : 0);
})();
