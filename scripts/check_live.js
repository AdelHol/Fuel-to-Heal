// Daily check of the live app: read-only, needs no password.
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
      last = Error('status ' + r.status);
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
  'App loads': async () => {
    const r = await get(URL_),
      t = await r.text();
    must(r.ok && t.includes('Doplnit výdej'), 'status ' + r.status);
    must(t.includes('Content-Security-Policy'), 'content security policy missing');
  },
  'All app files are served': async () => {
    const sw = await (await get(URL_ + 'sw.js')).text(),
      files = JSON.parse(sw.match(/FILES = (\[.*?\]);/s)[1]);
    files.push('vendor/pdf.min.js', 'vendor/ocr/worker.min.js', 'vendor/ocr/ces.traineddata.gz');
    for (const f of files) must((await get(URL_ + f, { method: 'HEAD' })).ok, 'missing ' + f);
  },
  'Data unreadable without sign-in': async () => {
    for (const p of ['data/users/x/lists/meals', 'data', 'test']) {
      const r = await get(
        `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${p}?key=${key}`,
      );
      must(r.status === 403, `${p}: status ${r.status}`);
    }
  },
  'Sign-in responds': async () => {
    const r = await get('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + key, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    must(/MISSING_|INVALID_/.test(await r.text()), 'status ' + r.status);
  },
  'Food search': async () => {
    const r = await get('https://search.openfoodfacts.org/search?q=tvaroh&page_size=2', UA);
    must((await r.json()).hits?.length, 'no result');
  },
  Barcode: async () => {
    const r = await get('https://world.openfoodfacts.org/api/v2/product/3017620422003.json?fields=product_name', UA);
    must((await r.json()).product?.product_name, 'product not found');
  },
  Weather: async () => {
    const r = await get(
      'https://api.open-meteo.com/v1/forecast?latitude=50&longitude=14&daily=temperature_2m_max&timezone=auto',
    );
    must((await r.json()).daily?.time?.length, 'no forecast');
  },
};
(async () => {
  let bad = 0;
  for (const [name, f] of Object.entries(CHECKS))
    await f().then(
      () => console.log('OK     ' + name),
      (e) => (bad++, console.log('FAIL   ' + name + ': ' + e.message)),
    );
  process.exit(bad ? 1 : 0);
})();
