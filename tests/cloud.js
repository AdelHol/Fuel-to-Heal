// Version with its own sign-in against the Firebase emulator (needs Java and firebase-tools, see README). Two
// browsers on one account, offline logging, another account, opening offline.
const { chromium } = require('playwright-core'),
  { execFile, execFileSync } = require('child_process'),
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
const mail = `zkouska-${process.pid}@example.com`;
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
    blocked = [],
    hosts = new Set(),
    device = async () => {
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }),
        p = await c.newPage();
      p.setDefaultTimeout(8000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on(
        'console',
        (m) => /Content Security Policy/.test(m.text()) && !/www\.google\.com/.test(m.text()) && blocked.push(m.text()),
      );
      p.on('request', (q) => hosts.add(new URL(q.url()).host));
      await p.goto(url, { waitUntil: 'domcontentloaded' });
      await p.waitForSelector('#login[open]');
      return [c, p];
    },
    sign = async (p, button, mail) => {
      await p.fill('#l_mail', mail);
      await p.fill('#l_pass', 'zkouska-12345');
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
    await sign(a, '#lf .main', mail);
    await a.waitForFunction(() => /nesedí/.test(document.querySelector('#l_msg').textContent));
    await sign(a, '#l_new', mail);
    await a.waitForFunction(() => db && !document.querySelector('#login').open);
    await meal(a, 'm1', 'Oběd z telefonu');
    // Firestore itself has no nested arrays.
    await a.evaluate(() => put('foods', 'f1', { name: 'Zkouška', kcal: 1, units: [['kus', 50]] }));

    const [, c] = await device();
    await sign(c, '#lf .main', mail);
    await sees(c, 'Oběd z telefonu');
    await c.waitForFunction(() => mine.some((x) => x.units?.[0]?.[1] === 50));

    // A name with code shows as text, and the browser blocks foreign scripts and servers.
    await meal(a, 'x1', '<img src=x onerror="window.hacked=1"><b>Pokus</b>');
    await sees(a, '<b>Pokus</b>');
    assert.equal(await a.evaluate(() => window.hacked), undefined);
    assert.deepEqual(blocked, []);
    assert.equal(
      await a.evaluate(() => {
        const s = document.createElement('script');
        s.textContent = 'window.hacked=1';
        document.body.append(s);
        return fetch('https://example.com/', { mode: 'no-cors' }).then(
          () => 'odesláno',
          () => String(window.hacked || 'zakázáno'),
        );
      }),
      'zakázáno',
    );
    await a.evaluate(() => del('meals', 'x1'));
    // The barcode is read by the bundled reader.
    await a.evaluate(() => (window.BarcodeDetector = undefined));
    assert.match(
      await a.evaluate(async () => {
        await script('vendor/zxing.js');
        return typeof ZXing.BrowserMultiFormatReader;
      }),
      /function/,
    );
    // Manual workouts count for past days too, or yesterday would look better covered than it was. Future ones stay
    // plans.
    const train3 = await a.evaluate(async () => {
      await put('settings', 'main', { w: 60, h: 170, a: 30, s: 'f', n: 1.5 });
      const rest = target(shift(now(), -1)).kcal;
      await put('plans', 't1', { date: shift(now(), -1), g: 'run', min: 60 });
      await put('plans', 't2', { date: shift(now(), 1), g: 'run', min: 60 });
      await new Promise((ok) => setTimeout(ok, 300));
      const b = balance(shift(now(), -1));
      return [b.total - rest > 300, b.act > 300, acts.length, plans.length];
    });
    assert.deepEqual(train3, [true, true, 1, 1]);
    // Garmin through the scheduled run: loads data, saves them to the account and the phone shows them. The log must
    // not reveal anything personal.
    let guessed = true;
    const ago = (n) => new Date(Date.now() - n * 864e5).toLocaleDateString('sv'),
      KEY = 'zkusebni-klic-pro-test-123456',
      fake = http.createServer((q, r) => {
        const u = new URL(q.url, 'http://x');
        if (u.pathname.endsWith('/token'))
          return q.headers.authorization === 'ApiKey ' + KEY ? r.end('jwt') : r.writeHead(401).end();
        // A 27-day cycle: monthly steps would skip a start. The third is only Garmin's estimate so far.
        const cycleAt = (k) => {
          const n = [...Array(20)].map((_, i) => 11 + i * 27).find((n) => ago(n) <= k);
          return { startDate: { localDate: ago(n) }, periodLength: 5, predictedCycle: guessed && n === 65 };
        };
        const act = (n, typeKey, min, calories) => ({
            startTimeLocal: ago(n) + ' 07:33:00',
            activityType: { typeKey },
            duration: min * 60,
            calories,
            distance: min * 180,
            averageSpeed: 3,
            elevationGain: 120,
            averageHR: 147,
          }),
          v = /activitylist/.test(u.pathname)
            ? [act(1, 'running', 58, 612), act(3, 'indoor_cycling', 80, 662)]
            : /menstrualcycle/.test(u.pathname)
              ? cycleAt(u.pathname.slice(-10))
              : /dailysummaries/.test(u.pathname)
                ? {
                    data: [1, 2, 3, 4, 5, 6, 7].map((n) => ({
                      calendarDate: ago(n),
                      heartRate: { restingValue: 52 + n },
                      calories: { burnedTotal: 2450, burnedActive: 700 },
                      movement: { steps: { value: 9000 + n * 100 }, floorsAscended: { value: 0 } },
                      stress: { avgLevel: 20 + n },
                      bodyBattery: { minValue: 15, maxValue: 88 },
                    })),
                  }
                : /dailySleepSummaries/.test(u.pathname)
                  ? [1, 2, 3, 4, 5, 6, 7].map((n) => ({
                      calendarDate: ago(n),
                      sleepTimeSeconds: 28800 - n * 600,
                      deepSleepSeconds: 5400,
                      lightSleepSeconds: 16200,
                      remSleepSeconds: 7200,
                      sleepScores: { overall: { value: 80 + n } },
                      sleepStartTimestampLocal: Date.UTC(2026, 11, 1, 22, 40),
                      sleepEndTimestampLocal: Date.UTC(2026, 11, 2, 6, 40),
                    }))
                  : /hrv-service/.test(u.pathname)
                    ? {
                        hrvSummaries: [1, 2, 3].map((n) => ({
                          calendarDate: ago(n),
                          lastNightAvg: 60 + n,
                          status: 'BALANCED',
                        })),
                      }
                    : null;
        v ? r.end(JSON.stringify(v)) : r.writeHead(404).end();
      });
    await new Promise((ok) => fake.listen(0, '127.0.0.1', ok));
    const sync = (extra) =>
      new Promise((ok) =>
        execFile(
          'node',
          [path.join(__dirname, '../server/garmin_cloud.js')],
          {
            env: {
              PATH: process.env.PATH,
              FB_CONFIG: dir + '/config.js',
              AUTH_BASE: 'http://127.0.0.1:9099/identitytoolkit.googleapis.com',
              STORE_BASE: 'http://127.0.0.1:8080',
              PAUSE: '1',
              GARMIN_BASE: 'http://127.0.0.1:' + fake.address().port,
              ...extra,
            },
          },
          (e, out, err) => ok([e?.code || 0, out.trim(), err]),
        ),
      );
    const who = { GARMIN_KEY: KEY, APP_EMAIL: mail, APP_PASSWORD: 'zkouska-12345' };
    assert.deepEqual(await sync({}), [0, 'Result: not_set', '']);
    assert.deepEqual(await sync({ ...who, APP_PASSWORD: 'spatne' }), [1, 'Result: login_refused', '']);
    assert(await a.isHidden('[data-garmin] >> nth=0'));
    assert.deepEqual(await sync(who), [0, 'Result: ok', '']);
    await a.waitForFunction(() => gActs.length === 2 && cyc.length > 12);
    const g = await a.evaluate(() => [
      // A manual run on the same day was replaced by the Garmin record, the ride counted on another day.
      acts.map((x) => x.g).sort(),
      train(shift(now(), -1)).all.map((x) => Math.round(x.kcal)),
      balance(shift(now(), -1)).act,
      document.querySelector('#garmin').textContent,
      document.querySelector('[data-b=garmin]').textContent,
      document.querySelector('[data-b=garmin]').hidden,
    ]);
    // Sleep, HRV, stress and steps are in Tělo with own average and chart.
    const rec = await a.evaluate(() => {
      day = shift(now(), -1);
      btab = 'garmin';
      show('telo');
      draw();
      const t = $('rec').innerText;
      return [
        t,
        $('recbox').hidden,
        document.querySelectorAll('#recchart rect:not(.hit)').length,
        [...document.querySelectorAll('#recchart text')].map((e) => e.textContent).join(' '),
        gActs[0].km,
        well[day].floors,
      ];
    });
    for (const w of [
      /Celkem\s+7 h 50 min/,
      /REM\s+2 h 00 min/,
      /22:40–06:40/,
      /vyrovnané/,
      /Kroky\s+9.?100/,
      /HRV v noci\s+61 ms/,
    ])
      assert.match(rec[0], w);
    const axis = rec.splice(3, 1)[0];
    assert.deepEqual(rec.slice(1), [false, 7, 10.44, 0]);
    // Value axis from zero and a date every seven days up to today.
    assert.match(axis, /^0 h .*\d h/);
    const today = new Date();
    assert(axis.includes(` ${today.getDate()}.${today.getMonth() + 1}.`), axis);
    if (process.env.SHOTS) await a.screenshot({ path: process.env.SHOTS + '/regenerace.png', fullPage: true });
    await a.waitForFunction(() => cyGuess.length === 1);
    // If sleep is missing, the page says so and shows the last one. Cycle has days since start and length.
    const night = await a.evaluate(() => {
      day = now();
      draw();
      // A day with data but no sleep.
      const y = shift(now(), -1),
        full = well[y];
      day = y;
      well[y] = { ...full, slm: null, sleep: '' };
      draw();
      const health = $('rec').innerText;
      well[y] = full;
      day = shift(now(), 1);
      draw();
      const none = $('rec').innerText;
      day = now();
      btab = 'cycle';
      draw();
      return [health, $('cyfacts').innerText, $('lens').innerText, $('cygap').innerText, none];
    });
    assert.match(night[0], /zatím neposlal[^]*Poslední je z[^]*Kroky/);
    assert.match(night[1], /poslední menstruace \(.+\) 11 dní\s+Poslední celý cyklus 27 dní/);
    // The estimate isn't saved, starts before it are, and the page points out the gap.
    assert.equal(night[2].match(/27 dní/g).length, 7);
    assert.match(night[2], /54 dní/);
    assert.match(night[4], /nic neposlal\. Poslední data jsou z/);
    assert.match(night[3], /chybí zápis\. Garmin tam má jen nepotvrzený odhad/);
    // Once confirmed in Garmin the start is added, a deleted record doesn't come back.
    guessed = false;
    const gone = ago(92);
    await a.evaluate((d) => del('cycle', d), gone);
    assert.deepEqual(await sync({ ...who, CYCLE_EVERY: '1' }), [0, 'Result: ok', '']);
    await a.waitForFunction((d) => cyc.some((c) => c.date === d), ago(65));
    assert.equal(await a.evaluate((d) => cyc.some((c) => c.date === d), gone), false);
    await a.evaluate((d) => put('cycle', d, { date: d, end: null }), gone);
    // Supplement: entry in IU, tick, sum with food, history after an edit, deletion.
    const sup = await a.evaluate(async () => {
      const wait = () => new Promise((ok) => setTimeout(ok, 250));
      nt = 1;
      show('dnes');
      $('vitnew').click();
      $('v_name').value = 'Déčko <b>';
      $('v_d').value = 2000;
      $('v_unit').value = 'IU';
      $('v_fe').value = '14';
      $('v_n').value = 2;
      $('v_other').value = 'vitamin K2 100 µg';
      $('vf').requestSubmit();
      await wait();
      // A new supplement is logged at once, the button undoes it.
      const auto = vitSum(day).fe;
      document.querySelector('[data-vt]').click();
      await wait();
      const out = [$('vits').innerText, vitSum(day)];
      document.querySelector('[data-vt]').click();
      await wait();
      out.push(vitSum(day), $('nuts').innerText, $('vitwarn').innerText, eaten(day).kcal);
      document.querySelector('[data-ve]').click();
      out.push($('v_d').value);
      $('v_d').value = 10;
      $('vf').requestSubmit();
      await wait();
      out.push(vitSum(day).d, vits[0].d, auto);
      return out;
    });
    assert.match(sup[0], /Déčko <b>[^]*2× · Železo 28 mg, Vitamin D 100 µg \(4.?000 IU\), vitamin K2/);
    assert.equal(sup[1].d, 0);
    assert.deepEqual([sup[2].d, sup[2].fe], [100, 28]);
    assert.match(sup[3], /Z toho doplňky 28 mg/);
    assert.deepEqual(sup.slice(6), ['50', 100, 10, 28]);
    // Six colour combinations, the choice is saved to the account and the device.
    await a.evaluate(() => $('opentheme').click());
    for (const [t, m] of ['green', 'navy', 'red'].flatMap((t) => [
      [t, 'dark'],
      [t, 'light'],
    ])) {
      await a.click(`[data-th=${t}]`);
      await a.click(`[data-md=${m}]`);
      if (process.env.SHOTS) {
        await a.click('#themed [data-x]');
        for (const x of ['dnes', 'telo']) {
          await a.evaluate((x) => show(x), x);
          await a.screenshot({ path: `${process.env.SHOTS}/${t}-${m}-${x}.png`, fullPage: true });
        }
        await a.evaluate(() => $('opentheme').click());
      }
    }
    await a.waitForFunction(() => look.theme === 'red' && look.mode === 'light');
    assert.equal(await a.evaluate(() => localStorage.getItem('theme')), 'red light');
    await a.click('[data-th=green]');
    await a.click('[data-md=dark]');
    await a.click('#themed [data-x]');
    await a.evaluate(() => {
      nt = 0;
      btab = 'garmin';
      show('telo');
      setLang('en');
      redraw();
    });
    const left = await a.evaluate(() =>
      [...document.querySelectorAll('#b_garmin .card, #themed'), ($('b_cycle').hidden = false) || $('b_cycle')]
        .map((x) => x.innerText)
        .join('\n')
        .match(/^.*[ěščřžůť].*$/gim),
    );
    assert.equal(left, null);
    await a.evaluate(() => {
      setLang('cs');
      redraw();
      day = now();
      show('dnes');
    });
    assert.deepEqual(g[0], ['ride', 'run']);
    assert.deepEqual(g[1], [612]);
    assert.equal(g[2], 700);
    assert.match(g[3], /^Garmin načtený .*několik hodin\. Garmin neposlal: váha\.$/);
    assert.deepEqual(g.slice(4), ['Zdravotní data', false]);
    if (process.env.SHOTS) {
      await a.evaluate(() => show('trenink'));
      await a.screenshot({ path: process.env.SHOTS + '/garmin.png', fullPage: true });
      await a.evaluate(() => show('dnes'));
    }
    // A refused key doesn't delete saved workouts. Stale data are admitted.
    assert.deepEqual(await sync({ ...who, GARMIN_KEY: 'jiny-klic-ktery-neplati' }), [1, 'Result: key_invalid', '']);
    await a.waitForFunction(() => gCode === 'key_invalid' && gActs.length === 2);
    assert.match(await a.textContent('#garmin'), /přestal platit/);
    assert.match(
      await a.evaluate(() => {
        const keep = garminAt;
        garminAt = Date.now() - 30 * 36e5;
        gCode = '';
        drawGarmin();
        const t = document.querySelector('#garmin').textContent;
        garminAt = keep;
        drawGarmin();
        return t;
      }),
      /^Pozor, Garmin se naposledy načetl/,
    );
    fake.close();
    // The backup contains what was logged.
    await a.evaluate(() => $('openlinks').click());
    const [file] = await Promise.all([a.waitForEvent('download'), a.click('#backup')]);
    assert.match(fs.readFileSync(await file.path(), 'utf8'), /Oběd z telefonu/);
    await a.click('#links [data-x]');

    // Offline: an entry shows at once, survives closing the app and reaches the other device after reconnecting.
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

    await a.evaluate(() => $('openlinks').click());
    await a.waitForFunction(() => /uložené na serveru/.test($('syncst').textContent));
    if (process.env.SHOTS) await a.screenshot({ path: process.env.SHOTS + '/ucet.png' });
    await a.click('#logout');
    await a.waitForSelector('#login[open]');
    assert(!(await a.textContent('#meals')).includes('Svačina'));

    // Another account sees nothing and can't write to foreign data.
    const owner = await c.evaluate(() => root),
      [, x] = await device();
    await sign(x, '#l_new', 'cizi-' + mail);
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
    // A new person starts empty: own settings give the goal, activity counts fully and a man has no cycle.
    const start = await x.evaluate(() => [
      set,
      meals.length,
      acts.length,
      !$('first').hidden,
      $('s_ak').value,
      look.av,
    ]);
    assert.deepEqual(start, [null, 0, 0, true, '1', undefined]);
    await x.evaluate(() => $('firstset').click());
    for (const [k, v] of Object.entries({ w: 80, h: 182, a: 40 })) await x.fill('#s_' + k, String(v));
    await x.selectOption('#s_s', 'm');
    await x.click('#setf button[type=submit]');
    await x.waitForFunction(() => set?.w === 80);
    const man = await x.evaluate(async () => {
      await put('plans', 'p1', { date: now(), g: 'run', min: 60, id: 'p1' });
      await new Promise((ok) => setTimeout(ok, 400));
      const t = target(now());
      show('kalendar');
      const legend = document.querySelector('.legend .cycle').offsetHeight;
      show('telo');
      return [
        Math.round(t.rmr),
        t.base / t.rmr,
        t.ex === t.exAll && t.ex > 0,
        t.fe,
        legend,
        document.querySelector('[data-b=cycle]').hidden,
        $('ring').getClientRects().length,
        $('garmin').textContent,
      ];
    });
    // Mifflin–St Jeor for men: 10 × 80 + 6.25 × 182 − 5 × 40 + 5.
    assert.deepEqual(man, [
      1743,
      1.5,
      true,
      11,
      0,
      true,
      0,
      'Garmin ještě není připojený. Trénink zatím zapisuj ručně v Aktivitě.',
    ]);
    if (process.env.SHOTS) await x.screenshot({ path: process.env.SHOTS + '/muz.png', fullPage: true });
    // Nobody gets to the data without signing in.
    const bare = await fetch(
      `http://127.0.0.1:8080/v1/projects/demo-fuel/databases/(default)/documents/${owner}/lists/meals`,
    );
    assert.equal(bare.status, 403);
    // After an outage Firestore tries an image on www.google.com, the browser blocks it anyway.
    const far = [...hosts].filter((h) => !/^127\.0\.0\.1|^$|example\.com|^www\.google\.com$/.test(h));
    assert.deepEqual(far, []);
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
