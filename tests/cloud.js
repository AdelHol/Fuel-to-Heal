// Verze s vlastním přihlášením proti emulátoru Firebase (vyžaduje Javu a firebase-tools, viz README).
// Dva prohlížeče jednoho účtu, zápis bez signálu, cizí účet a otevření aplikace bez signálu.
const { chromium } = require('playwright-core'),
  { execFileSync } = require('child_process'),
  assert = require('assert'),
  fs = require('fs'),
  http = require('http'),
  os = require('os'),
  path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-')),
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
  const url = `http://127.0.0.1:${srv.address().port}/`,
    b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' }),
    errors = [],
    device = async () => {
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }),
        p = await c.newPage();
      p.setDefaultTimeout(8000);
      p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(url, { waitUntil: 'domcontentloaded' });
      await p.waitForSelector('#login[open]');
      return [c, p];
    },
    sign = async (p, button, mail) => {
      await p.fill('#l_mail', mail);
      await p.fill('#l_pass', 'zkouska-123');
      await p.click(button);
    },
    meal = (p, id, name) =>
      p.evaluate(
        ([id, name]) =>
          put('meals', id, { date: now(), meal: 'l', name, g: 100, kcal: 500, c: 50, p: 20, f: 20, at: Date.now() }),
        [id, name],
      ),
    sees = (p, t) => p.waitForFunction((t) => document.querySelector('#meals').textContent.includes(t), t);
  try {
    const [phone, a] = await device();
    if (process.env.SHOTS) await a.screenshot({ path: process.env.SHOTS + '/login.png' });
    await sign(a, '#lf .main', 'zkouska@example.com');
    await a.waitForFunction(() => /nesedí/.test(document.querySelector('#l_msg').textContent));
    await sign(a, '#l_new', 'zkouska@example.com');
    await a.waitForFunction(() => db && !document.querySelector('#login').open);
    await meal(a, 'm1', 'Oběd z telefonu');
    // Pole v poli Firestore samo neumí.
    await a.evaluate(() => put('foods', 'f1', { name: 'Zkouška', kcal: 1, units: [['kus', 50]] }));

    const [, c] = await device();
    await sign(c, '#lf .main', 'zkouska@example.com');
    await sees(c, 'Oběd z telefonu');
    await c.waitForFunction(() => mine.some((x) => x.units?.[0]?.[1] === 50));

    // Bez signálu: zápis se ukáže hned, přežije zavření aplikace a po připojení dorazí na druhé zařízení.
    await a.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true));
    await phone.setOffline(true);
    await a.evaluate(() => dispatchEvent(new Event('offline')));
    await meal(a, 'm2', 'Svačina bez signálu');
    await sees(a, 'Svačina bez signálu');
    await a.evaluate(() => del('meals', 'm1'));
    await a.reload({ waitUntil: 'domcontentloaded' });
    await sees(a, 'Svačina bez signálu');
    assert(!(await a.textContent('#meals')).includes('Oběd z telefonu'));
    assert(!(await c.textContent('#meals')).includes('Svačina bez signálu'));
    await phone.setOffline(false);
    await c.waitForFunction(
      () => /Svačina bez signálu/.test($('meals').textContent) && !/Oběd z telefonu/.test($('meals').textContent),
      null,
      { timeout: 40000 },
    );

    await a.click('#openlinks');
    await a.waitForFunction(() => /uložené na serveru/.test($('syncst').textContent));
    if (process.env.SHOTS) await a.screenshot({ path: process.env.SHOTS + '/ucet.png' });
    await a.click('#logout');
    await a.waitForSelector('#login[open]');
    assert(!(await a.textContent('#meals')).includes('Svačina'));

    // Cizí účet nevidí nic a do cizích dat nezapíše.
    const owner = await c.evaluate(() => root),
      [, x] = await device();
    await sign(x, '#l_new', 'cizi@example.com');
    await x.waitForFunction(() => db && !document.querySelector('#login').open);
    const got = await x.evaluate(
      (o) =>
        new Promise((ok) =>
          db.collection(o + '/lists/meals').onSnapshot(
            () => ok('data'),
            (e) => ok(e.code),
          ),
        ),
      owner,
    );
    assert.equal(got, 'permission-denied');
    assert.deepEqual(errors, []);
    console.log('Cloud OK');
  } finally {
    await b.close();
    srv.close();
    fs.rmSync(dir, { recursive: true });
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
