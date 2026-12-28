// A whole day on the phone by touch only: new account, every tab, every dialog, real saving to the Firebase emulator.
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
  // Search and weather have invented replies, nothing is sent out.
  await c.route(/open-meteo|openfoodfacts/, (r) => {
    const u = r.request().url();
    if (/geocoding/.test(u))
      return r.fulfill({ json: { results: [{ name: 'Brno', latitude: 49.2, longitude: 16.6, country_code: 'CZ' }] } });
    if (/search\.openfoodfacts/.test(u))
      return r.fulfill({ json: { hits: [{ product_name: 'omega forte', brands: ['Zkušební'], code: '85912345' }] } });
    if (/product/.test(u)) return r.fulfill({ json: { product: { product_name: 'Železo forte', brands: 'Značka' } } });
    return r.fulfill({ status: 503, body: '' });
  });
  // Invented supplement label.
  const e = await b.newPage({ viewport: { width: 900, height: 520 }, deviceScaleFactor: 2 });
  await e.setContent(
    `<body style="font:30px Arial;margin:40px"><p>Obsah účinných látek v denní dávce (2 tablety):</p><table cellpadding="10">
    <tr><td>Železo</td><td>14 mg</td><td>100 %</td></tr><tr><td>Hořčík</td><td>100 mg</td><td>27 %</td></tr>
    <tr><td>Vitamin D3</td><td>25 µg (1000 IU)</td><td>500 %</td></tr></table><p>Obsahuje bisglycinát železnatý.</p>`,
  );
  const shot = await e.screenshot();
  await e.close();
  const tap = async (s, o) => {
      step = s;
      const l = typeof s === 'string' ? p.locator(s).first() : s;
      await l.tap(o);
    },
    text = (s, re, timeout = 6000) =>
      p.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s).textContent), [s, re.source], {
        timeout,
      }),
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

    // Settings and avatar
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

    // Week towards races: locked, unlocked after a full last week, locked again by the stricter limit and by alcohol
    await tab('motivace');
    await text('#wksay', /Tenhle týden 0 ze 7 dní/);
    assert.equal(await p.locator('#races').isVisible(), false);
    const fill = (kcal, name = 'Zkušební jídlo') =>
      p.evaluate(
        async ([kcal, name]) => {
          for (const k of weekOf(shift(now(), -7)))
            await put('meals', 'tyden' + k, { date: k, time: '12:00', meal: 'oběd', name, kcal, c: 0, p: 0, f: 0 });
        },
        [kcal, name],
      );
    const rmr = await p.evaluate(() => target(now()).rmr);
    await fill(Math.round(rmr * 0.9));
    await p.waitForFunction(() => meals.length === 7 && meals.every((m) => m.kcal > 0));
    assert.equal(await p.evaluate(() => racesUntil()), '');
    await fill(Math.round(rmr) + 5);
    await p.waitForSelector('#races', { state: 'visible' });
    assert.equal(await p.evaluate(() => racesUntil() === weekOf(now())[6]), true);
    await tap('#raceadd summary');
    await p.fill('#r_name', 'Zkušební běh');
    await p.fill('#r_date', await p.evaluate(() => shift(now(), 30)));
    await p.fill('#r_url', 'https://example.com/beh');
    await tap('#racef .main');
    await text('#racel', /Zkušební běh.*za 30 dní/);
    if (process.env.SHOT) await p.locator('#week').screenshot({ path: process.env.SHOT });
    await tap('#racel [data-race]');
    await p.waitForFunction(() => !document.querySelector('#racel li'));
    await tap('#week > details summary');
    await p.selectOption('#wkgoal', 'full');
    await p.waitForSelector('#races', { state: 'hidden' });
    await p.selectOption('#wkgoal', 'min');
    await p.waitForSelector('#races', { state: 'visible' });
    await fill(Math.round(rmr) + 5, 'vodka');
    await p.waitForSelector('#races', { state: 'hidden' });
    await p.evaluate(() => Promise.all(meals.map((m) => del('meals', m.id))));
    await p.waitForFunction(() => meals.length === 0);
    await tab('dnes');
    assert.equal(await p.locator('#week').isVisible(), false);

    // Food: search, portion, edit, delete and undo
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
    // Alcohol in dl and ml is saved as entered
    await p.fill('#q', 'víno červené');
    await text('#res li', /Víno červené/);
    await tap('#res li');
    await open('#pd');
    await p.selectOption('#p_unit', { label: 'dl' });
    assert.equal(await p.inputValue('#p_n'), '1.5');
    await p.fill('#p_n', '2');
    await tap('#pf .main');
    await text('#logged', /2 dl, /);
    assert.deepEqual(await p.evaluate(() => meals.filter((m) => m.q).map((m) => [m.g, m.q])), [[200, '2 dl']]);
    await p.evaluate(() => del('meals', meals.find((m) => m.q).id));
    await p.fill('#q', 'vodka');
    await text('#res li', /Destilát/);
    await tap('#res li');
    await p.selectOption('#p_unit', { label: 'ml' });
    assert.equal(await p.inputValue('#p_n'), '40');
    await p.selectOption('#p_unit', { label: 'l' });
    assert.equal(await p.inputValue('#p_n'), '0.04');
    await tap('#pd [data-x]');
    await p.waitForFunction(() => meals.length === 1);
    // Own food, history, saved meals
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
    // Barcode from an image
    await p.setInputFiles('#bar', path.join(__dirname, 'ean.png'));
    await p.waitForSelector('#pd[open], #nd[open]', { timeout: 15000 });
    await tap((await p.locator('#pd[open]').count()) ? '#pd [data-x]' : '#nd [data-x]');

    // Dnes: nutrient tabs, supplements, simulation
    await tab('dnes');
    await tap('[data-n="1"]');
    // Supplement by brand and count only, no composition
    await tap('#vitnew');
    await open('#vd');
    await p.fill('#v_name', 'Zkušební hořčík');
    await p.fill('#v_n', '2');
    await tap('#vf .main');
    await shut('#vd');
    await text('#vits', /Zkušební hořčík2× · složení chybí/);
    await p.waitForFunction(() => vitDay(now())[0]?.n === 2);
    // Search by brand: a known product with composition, others from Open Food Facts by name only
    await tap('#vitnew');
    await p.fill('#v_name', 'pillar omega');
    await text('#v_hits', /Ultra Omega.*EPA 540 mg/);
    assert.equal(await p.locator('#v_hits li').count(), 1);
    await tap('#v_far');
    await text('#v_hits', /Zkušební omega forte/);
    await tap('#v_hits li');
    assert.match(await p.inputValue('#v_other'), /DHA 360 mg/);
    await p.fill('#v_n', '3');
    await tap('#vf .main');
    await shut('#vd');
    await text('#vits', /Ultra Omega, kapsle3× · omega-3/);
    await tap('#vitnew');
    await p.fill('#v_name', 'omega pillar');
    await tap('#v_hits li');
    await open('#vqd');
    await tap('#vqd [data-x]');
    // Scanned code: first time the name is filled in and the composition read from a photo, next time only the count
    // is needed.
    await p.setInputFiles('#vitbar', path.join(__dirname, 'ean.png'));
    await open('#vd');
    await p.waitForFunction(() => document.querySelector('#v_name').value === 'Značka Železo forte');
    await tap('#v_more summary');
    await p.setInputFiles('#v_shot', { name: 'etiketa.png', mimeType: 'image/png', buffer: shot });
    await text('#v_msg', /Opsáno/, 60000);
    assert.deepEqual(await p.evaluate(() => ['fe', 'mg', 'd', 'b12', 'zn', 'per'].map((k) => $('v_' + k).value)), [
      '14',
      '100',
      '25',
      '',
      '',
      '2',
    ]);
    await tap('#vf .main');
    await shut('#vd');
    await p.waitForFunction(() => vitSum(now()).fe === 7);
    await p.setInputFiles('#vitbar', path.join(__dirname, 'ean.png'));
    await open('#vqd');
    await p.fill('#vq_n', '3');
    await tap('#vq .main');
    await p.waitForFunction(() => vitSum(now()).fe === 21);
    // Tapping the name also changes the count
    await tap('#vits [data-vq]');
    await open('#vqd');
    await tap('#vqd [data-x]');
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

    // Moving between days
    await p.evaluate(() => scrollTo(0, 0));
    await tap('#prev');
    await p.waitForFunction(() => day !== now());
    await tap('#today');
    await p.waitForFunction(() => day === now());

    // Activity and weather
    await tab('trenink');
    await p.fill('#pmin', '45');
    await tap('#addplan');
    await p.waitForFunction(() => /Kolo, 45 min/.test(document.querySelector('#acts').textContent));
    // Food around the workout: within the goal, logged with one tap and undone
    await text('#fuellist', /Kolo, 45 min.*Před.*sacharidy 60 g.*Po, do 2 hodin.*sacharidy 60 g, bílkoviny 18 g/);
    const goal = await p.evaluate(() => target(now()).kcal),
      count = await p.evaluate(() => meals.length);
    await tap('#fuellist [data-fuel]');
    await p.waitForFunction((n) => meals.length === n + 3, count);
    assert.equal(await p.evaluate(() => target(now()).kcal), goal);
    await tap('#toast button');
    await p.waitForFunction((n) => meals.length === n, count);
    assert.deepEqual(
      await p.evaluate(() => {
        const f = (g, min) => fuelFor({ g, min });
        return [f('run', 20), f('yoga', 60), f('run', 45).hour, f('run', 75).hour, f('ride', 180).hour];
      }),
      [null, null, 0, 30, 60],
    );
    await p.fill('#city', 'Brno');
    await tap('#wxb');
    await p.waitForFunction(() => document.querySelector('#weather').textContent.trim());

    // Tělo: InBody by hand and cycle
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

    // Calendar and trends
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

    // Menu: settings, connections with backup, colours, language
    await menu('openset');
    // The form is visible at once, not hidden under the avatars.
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

    // iPhones zoom in on smaller text in fields and the page would stay zoomed.
    const small = await p.evaluate(() =>
      [...document.querySelectorAll('input, select, textarea')]
        .filter((e) => !['file', 'checkbox', 'range'].includes(e.type) && parseFloat(getComputedStyle(e).fontSize) < 16)
        .map((e) => e.id),
    );
    assert.deepEqual(small, []);
    // Everything is back after reopening.
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => db && set?.w === 60 && meals.length === 2 && checks.length && cyc.length);
    assert.deepEqual(errors, []);
    console.log('Touch OK');
  } catch (e) {
    console.log('Step: ' + step, errors);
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
