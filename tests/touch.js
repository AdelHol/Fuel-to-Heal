// Celý den na telefonu jen dotykem: nový účet, každá záložka, každé okno, skutečné uložení do emulátoru Firebase.
const { chromium } = require('playwright-core'),
  { execFileSync } = require('child_process'),
  assert = require('assert'),
  fs = require('fs'),
  http = require('http'),
  os = require('os'),
  path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'touch-')),
  dist = path.join(dir, 'dist'),
  TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png' };
fs.writeFileSync(
  dir + '/config.js',
  'window.FIREBASE={apiKey:"demo",projectId:"demo-fuel",authDomain:"localhost",emulator:true};',
);
execFileSync('node', [path.join(__dirname, '../scripts/build_cloud.js')], {
  env: { ...process.env, DIST: dist, FB_CONFIG: dir + '/config.js' },
});
const srv = http.createServer((q, r) => {
  const f = path.join(dist, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]);
  if (!f.startsWith(dist) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'text/plain' }).end(fs.readFileSync(f));
});
(async () => {
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' }),
    c = await b.newContext({
      viewport: { width: 375, height: 667 },
      isMobile: true,
      hasTouch: true,
      acceptDownloads: true,
      serviceWorkers: 'block',
    }),
    p = await c.newPage(),
    errors = [];
  let step = 'start';
  p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => errors.push(step + ': ' + e.message));
  p.on('dialog', (d) => d.accept());
  // Hledání a počasí mají v testu vymyšlené odpovědi, ven se nic neposílá.
  await c.route(/open-meteo|openfoodfacts/, (r) => {
    const u = r.request().url();
    if (/geocoding/.test(u))
      return r.fulfill({ json: { results: [{ name: 'Brno', latitude: 49.2, longitude: 16.6, country_code: 'CZ' }] } });
    return r.fulfill({ status: 503, body: '' });
  });
  const tap = async (s, o) => {
      step = s;
      const l = typeof s === 'string' ? p.locator(s).first() : s;
      await l.tap(o);
    },
    text = (s, re) =>
      p.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s).textContent), [s, re.source]),
    open = (s) => p.waitForSelector(s + '[open]'),
    shut = (s) => p.waitForFunction((s) => !document.querySelector(s).open, s),
    tab = (t) => tap(`.tabs [data-t=${t}]`),
    menu = async (id) => {
      await tap('#menu');
      await open('#menud');
      await tap(`#menud [data-open=${id}]`);
      await shut('#menud');
    };
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'domcontentloaded' });
    await open('#login');
    await p.fill('#l_mail', `dotyk-${process.pid}@example.com`);
    await p.fill('#l_pass', 'zkouska-12345');
    await tap('#l_new');
    await p.waitForFunction(() => db && !document.querySelector('#login').open);

    // Moje údaje a panáček
    await tap('#firstset');
    for (const [k, v] of Object.entries({ w: 60, h: 170, a: 30 })) await p.fill('#s_' + k, String(v));
    await p.selectOption('#s_s', 'f');
    await tap('#setf [type=submit]');
    await p.waitForFunction(() => set?.w === 60);
    await tab('telo');
    await tap('[data-b=hand]');
    await tap(p.locator('#avs button').nth(3));
    await tap(p.locator('#scs button').nth(1));
    await p.waitForFunction(() => look.av === 3);
    await p.fill('#pain', '2');
    await p.fill('#where', 'koleno');
    await tap('#painf button');
    await p.waitForFunction(() => pains.length === 1);

    // Jídlo: hledání, porce, úprava, smazání a vrácení
    await tab('jidlo');
    await p.fill('#q', 'rohlík');
    await text('#res li', /[Rr]ohlík/);
    await tap('#res li');
    await open('#pd');
    await p.fill('#p_n', '2');
    await tap('#pf .main');
    await p.waitForFunction(() => meals.length === 1);
    await tap('#logged [data-e]');
    await open('#ed');
    await p.fill('#e_kcal', '321');
    await tap('#edf .main');
    await p.waitForFunction(() => meals[0].kcal === 321);
    await tap('#logged [data-d]');
    await p.waitForFunction(() => meals.length === 0);
    await tap('#toast button');
    await p.waitForFunction(() => meals.length === 1);
    // Vlastní potravina, historie, moje jídla
    await p.fill('#q', '');
    await tap('#newfood');
    await open('#nd');
    for (const [k, v] of Object.entries({ name: 'Zkušební kaše', kcal: 100, c: 15, p: 4, f: 2 }))
      await p.fill('#n_' + k, String(v));
    await tap('#nf .main');
    await shut('#nd');
    await p.waitForFunction(() => mine.some((x) => x.name === 'Zkušební kaše'));
    if (await p.locator('#pd[open]').count()) await tap('#pd [data-x]');
    await tap('[data-hs=mine]');
    await text('#res', /Zkušební kaše/);
    await tap('[data-hs=sets]');
    await tap('[data-hs=last]');
    await text('#res li', /[Rr]ohlík/);
    // Čárový kód z obrázku
    await p.setInputFiles('#bar', path.join(__dirname, 'ean.png'));
    await p.waitForSelector('#pd[open], #nd[open]', { timeout: 15000 });
    await tap((await p.locator('#pd[open]').count()) ? '#pd [data-x]' : '#nd [data-x]');

    // Dnes: záložky živin, doplňky, simulace
    await tab('dnes');
    await tap('[data-n="1"]');
    await tap('#vitnew');
    await open('#vd');
    await p.fill('#v_name', 'Zkušební hořčík');
    await tap('#vf .main');
    await shut('#vd').catch(() => {});
    if (await p.locator('#vd[open]').count()) {
      await p.locator('#v_nut input').first().fill('10');
      await tap('#vf .main');
      await shut('#vd');
    }
    await text('#dnes', /Zkušební hořčík/);
    await tap('[data-n="0"]');
    await tap('#simopen');
    await p.waitForSelector('#simbox:not([hidden])');
    await tap('[data-sc="2"]');
    const far = await p.locator('#simfood').boundingBox();
    await p.touchscreen.tap(far.x + far.width * 0.9, far.y + far.height / 2);
    assert.match(await p.textContent('#of'), /^Simulace: /);
    await tap('#simclose');
    await p.waitForSelector('#simbox', { state: 'hidden' });
    assert.doesNotMatch(await p.textContent('#of'), /Simulace/);
    await tap(p.locator('#tips button').first());
    await p.waitForFunction(() => meals.length === 2 || document.querySelector('dialog[open]'));
    if (await p.locator('#pd[open]').count()) await tap('#pd [data-x]');

    // Listování dny
    await p.evaluate(() => scrollTo(0, 0));
    await tap('#prev');
    await p.waitForFunction(() => day !== now());
    await tap('#today');
    await p.waitForFunction(() => day === now());

    // Aktivita a počasí
    await tab('trenink');
    await p.fill('#pmin', '45');
    await tap('#addplan');
    await p.waitForFunction(() => /Kolo, 45 min/.test(document.querySelector('#acts').textContent));
    await p.fill('#city', 'Brno');
    await tap('#wxb');
    await p.waitForFunction(() => document.querySelector('#weather').textContent.trim());

    // Tělo: InBody ručně a cyklus
    await tab('telo');
    await tap('[data-b=inbody]');
    await p.waitForSelector('#b_inbody:not([hidden])');
    await tap('[data-b=garmin]');
    await text('#b_garmin', /Garmin ještě není připojený/);
    await tap('[data-b=cycle]');
    await tap('#cytoday');
    await p.waitForFunction(() => cyc.length === 1);
    await p.waitForSelector('#cyl', { state: 'hidden' });
    await tap('#cymore summary');
    await p.waitForSelector('#cyl li');

    // Kalendář a vývoj
    await tab('kalendar');
    await tap('#calprev');
    await tap('#calnext');
    await tap('#caltoday');
    await tap('#calgrid button >> nth=0');
    await tap('#calopen');
    await p.waitForFunction(() => tab !== 'kalendar');
    await tab('kalendar');
    await tap('#ckf .main');
    await p.waitForFunction(() => checks.length === 1);
    await tab('vyvoj');
    for (const n of [90, 365, 14]) await tap(`[data-tr="${n}"]`);

    // Nabídka: údaje, propojení se zálohou, barvy, jazyk
    await menu('openset');
    // Formulář je hned vidět, není schovaný pod panáčky.
    await p.waitForFunction(() => tab === 'telo' && document.querySelector('#s_w').getBoundingClientRect().top < 400);
    await menu('openlinks');
    await open('#links');
    const [file] = await Promise.all([p.waitForEvent('download'), tap('#backup')]);
    assert.match(fs.readFileSync(await file.path(), 'utf8'), /Zkušební kaše/);
    await tap('#links [data-x]');
    await menu('opentheme');
    await tap('[data-th=navy]');
    await tap('[data-md=light]');
    assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'navy');
    await tap('#themed [data-x]');
    await menu('lang');
    await text('.tabs', /Today/);
    await menu('lang');
    await text('.tabs', /Dnes/);

    // Menší písmo v poli by iPhone při psaní přiblížil a stránka by zůstala rozjetá.
    const small = await p.evaluate(() =>
      [...document.querySelectorAll('input, select, textarea')]
        .filter((e) => !['file', 'checkbox', 'range'].includes(e.type) && parseFloat(getComputedStyle(e).fontSize) < 16)
        .map((e) => e.id),
    );
    assert.deepEqual(small, []);
    // Po novém otevření je všechno zpátky.
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => db && set?.w === 60 && meals.length === 2 && checks.length && cyc.length);
    assert.deepEqual(errors, []);
    console.log('Dotyk OK');
  } catch (e) {
    console.log('Krok: ' + step, errors);
    await p.screenshot({ path: path.join(os.tmpdir(), 'touch.png') }).catch(() => {});
    throw e;
  } finally {
    await b.close();
    srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
