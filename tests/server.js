// Local server with a fake Garmin: key entry, data load, data protection and persistence after restart.
const { chromium } = require('playwright-core'),
  assert = require('assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  http = require('http'),
  { spawn } = require('child_process');
const KEY = 'testovaci-klic-1234567890',
  day = (n) => {
    const d = new Date(Date.now() - n * 864e5);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
const fake = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'),
    a = q.headers.authorization;
  if (u.pathname.endsWith('/token')) return a === 'ApiKey ' + KEY ? r.end('jwt') : r.writeHead(401).end();
  if (a !== 'Bearer jwt') return r.writeHead(401).end();
  const v = {
    '/activitylist-service/activities/search/activities': [
      {
        startTimeLocal: day(0) + ' 07:33:00',
        activityType: { typeKey: 'indoor_cycling' },
        duration: 4827,
        calories: 662,
        averageHR: 147,
        maxHR: 186,
      },
      {
        startTimeLocal: day(1) + ' 10:48:00',
        activityType: { typeKey: 'skate_skiing_ws' },
        duration: 2540,
        calories: 315,
      },
    ],
    '/sleep-service/sleep/dailySleepSummariesByDate': [{ calendarDate: day(0), sleepTimeSeconds: 29520 }],
    [`/weight-service/weight/range/${day(30)}/${day(0)}`]: {
      dailyWeightSummaries: [{ calendarDate: day(2), weight: 60400, bodyFat: 20.5 }],
    },
    '/usersummary-service/v2/dailysummaries': {
      data: [
        {
          calendarDate: day(0),
          heartRate: { restingValue: 53 },
          calories: { burnedTotal: 2450, burnedActive: 910 },
        },
      ],
    },
    [`/periodichealth-service/menstrualcycle/summary/${day(0)}`]: {
      cycles: [
        { startDate: { date: day(40), localDate: day(40).split('-').map(Number) }, periodLength: 5 },
        { startDate: day(11), periodLength: 5 },
        { startDate: day(-18), periodLength: 5, predictedCycle: true },
      ],
    },
  }[u.pathname];
  // HRV is missing on purpose, the app should say so.
  v ? r.end(JSON.stringify(v)) : r.writeHead(404).end();
});
const meteo = http.createServer((q, r) => {
  if (q.url.includes('/api/v2/product/')) {
    // The first product is fine, the second has 1 everywhere and must be refused.
    const ok = q.url.includes('8590000000015'),
      v = (a) => (ok ? a : 1);
    const nutriments = {
      'energy-kcal_100g': v(250),
      carbohydrates_100g: v(30),
      proteins_100g: v(10),
      fat_100g: v(10),
      calcium_100g: 0.12,
    };
    return r.end(JSON.stringify({ product: { product_name: 'Nový výrobek', brands: 'Značka,Jiná', nutriments } }));
  }
  if (q.url.startsWith('/search?')) {
    // Search by name: the second product has no energy and must not pass.
    assert.match(q.url, /q=ovesn/);
    const n = { 'energy-kcal_100g': 60, carbohydrates_100g: 7, proteins_100g: 1, fat_100g: 3 };
    const hit = (code, product_name, nutriments) => ({ code, product_name, brands: ['xx:Oatly'], nutriments });
    return r.end(
      JSON.stringify({
        hits: [hit('7394376616228', 'Ovesny napoj zkusebni', n), hit('7394376616229', 'Bez hodnot', {})],
      }),
    );
  }
  if (q.url.includes('/v1/search'))
    return r.end(
      JSON.stringify(q.url.includes('Nikde') ? {} : { results: [{ name: 'Praha', latitude: 50, longitude: 14 }] }),
    );
  const daily = {
    time: [day(0)],
    temperature_2m_min: [-4.2],
    temperature_2m_max: [1.3],
    weather_code: [73],
    precipitation_sum: [2.4],
    wind_speed_10m_max: [18.4],
  };
  r.end(JSON.stringify({ daily }));
});
// Fake Claude Code: checks the prompt and returns a menu, or one food for a photo.
const FAKE_CLAUDE = `#!${process.execPath}
let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{
const c=JSON.parse(s).message.content,a=process.argv,t=c.at(-1).text;
const out=(o)=>console.log(JSON.stringify({type:'result',...o}));
if(a[a.indexOf('--tools')+1]!=='')return out({is_error:true,result:'tools'});
if(t.includes('ODHLASENO'))return out({is_error:true,result:"Authentication error"});
const m=(name,kcal)=>({name,g:100,kcal,c:10,p:10,f:5,ca:1,fe:1,mg:1,zn:1,d:0,b12:0});
const im=c.filter(x=>x.type==='image'&&x.source.data.length>3000).length;
if(t.includes('InBody')&&!im&&!t.includes('Weight(kg)'))return out({is_error:false,result:'{}'});
if(t.includes('InBody'))return out({is_error:false,result:'{"date":"2026-01-15","w":61.5,"h":171,"a":31,"s":"f","fat":12.3,"smm":27.4,"bmr":1433,"score":78,"visc":900}'});
if(t.includes('čárovým kódem'))return out({is_error:false,result:'{"code":"8590000000015"}'});
const img=c.filter(x=>x.type==='image'&&x.source.data.length>100).length;
out({is_error:false,result:'\`\`\`json '+JSON.stringify(img?[{...m('Testovací miska',150),id:null}]:{total:500,items:[m('Tvaroh z KT',300),m('Chléb z KT',200)]})+' \`\`\`'})})`;
(async () => {
  await new Promise((ok) => meteo.listen(0, '127.0.0.1', ok));
  await new Promise((ok) => fake.listen(0, '127.0.0.1', ok));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fuel-')),
    port = 4399,
    root = `http://localhost:${port}`,
    bin = path.join(dir, 'claude'),
    wxBase = 'http://127.0.0.1:' + meteo.address().port;
  fs.writeFileSync(bin, FAKE_CLAUDE, { mode: 0o755 });
  const start = async () => {
    const p = spawn(process.execPath, [path.join(__dirname, '../server/server.js')], {
      env: {
        ...process.env,
        GEO_BASE: wxBase,
        METEO_BASE: wxBase,
        OFF_BASE: wxBase,
        OFF_SEARCH: wxBase,
        CLAUDE_BIN: bin,
        PORT: port,
        DATA_DIR: dir,
        GARMIN_BASE: 'http://127.0.0.1:' + fake.address().port,
      },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    await new Promise((ok) => p.stdout.once('data', ok));
    return p;
  };
  let srv = await start();
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.on('pageerror', (e) => assert.fail(e));
    p.setDefaultTimeout(5000);
    // A reader that never answers must not block logging.
    await p.addInitScript(
      () =>
        (window.BarcodeDetector = class {
          detect = () => new Promise(() => {});
        }),
    );
    await p.route('https://cdn.jsdelivr.net/**', (r) => r.abort());
    await p.goto(root, { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => $('openset').click());
    for (const [k, v] of Object.entries({ w: 60, h: 170, a: 30, bf: 20 })) await p.fill('#s_' + k, String(v));
    await p.selectOption('#s_s', 'f');
    await p.click('#setf [type=submit]');
    await p.evaluate(() => $('openlinks').click());
    const stat = (re) =>
      p.waitForFunction((s) => new RegExp(s).test(document.querySelector('#links .gstat').textContent), re);
    await stat('Vlož klíč');
    await p.fill('#gkey', 'spatny-klic-1234567890');
    await p.click('#links [data-garmin]');
    await stat('nepřijal');
    await p.fill('#gkey', KEY);
    await p.click('#links [data-garmin]');
    await stat('^Připojeno.*Garmin neposlal: HRV');
    assert.equal(await p.inputValue('#gkey'), '');
    await p.screenshot({ path: path.join(os.tmpdir(), 'server-links.png') });
    assert.match(await p.textContent('#acts'), /Kolo, 80 min/);
    assert.match(await p.textContent('#rec'), /8 h 12 min.*53/);
    assert.match(await p.textContent('#calc'), /Garmin naměřil celkem zatím2.450 kcal/);
    assert.match(await p.textContent('#ring'), /12\.den cyklu/);
    assert.equal(await p.locator('#cyl li').count(), 2);
    await p.click('#links [data-x]');
    await p.click('.tabs [data-t=jidlo]');
    await p.fill('#q', 'rohlik');
    await p.waitForFunction(() => /^Rohlík/.test(document.querySelector('#res li').textContent));
    assert.match(await p.textContent('#res li'), /Rohlík, bílé pečivo\d+ kcal, 1 kus \(43 g\)/);
    await p.click('#res li');
    // Two pieces for lunch at 12:30, then the same amount in grams.
    await p.fill('#p_n', '2');
    await p.fill('#p_time', '12:30');
    assert.equal(await p.inputValue('#p_meal'), 'l');
    await p.selectOption('#p_unit', 'g');
    assert.equal(await p.inputValue('#p_n'), '86');
    assert.match(await p.innerText('#p_sum'), /kcal[^]*%[^]*Sacharidy[^]*Tuky[^]*Bílkoviny/);
    await p.click('#pf .main');
    await p.waitForFunction(() =>
      /Oběd.*Rohlík, bílé pečivo12:30, 86 g/.test(document.querySelector('#logged').textContent),
    );
    await p.waitForFunction(() => /Rohlík/.test(document.querySelector('#logged').textContent));

    // An entry with decimals can be edited, only time and meal change.
    await p.click('#res li');
    await p.selectOption('#p_unit', 'g');
    await p.fill('#p_n', '64.5');
    await p.fill('#p_time', '02:00');
    assert.equal(await p.inputValue('#p_meal'), 's3');
    await p.click('#pf .main');
    // The undo toast covers the bottom of the page for a while, so scroll the row to the middle.
    const late = p.locator('#logged li', { hasText: '02:00' }).locator('[data-e]');
    await late.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await late.click();
    await p.selectOption('#e_meal', 'd');
    await p.fill('#e_time', '19:15');
    await p.click('#edf .main');
    await p.waitForFunction(() => /Večeře.*19:15, 6[45] g/.test(document.querySelector('#logged').textContent));
    await p.click('#res li');
    await p.fill('#p_n', '900');
    await p.click('#pf .main');
    assert.match(await p.textContent('#p_per'), /nejvýš 5 000 g/);
    await p.click('#pd [data-x]');
    // Every basic food and dish has a named portion with a sensible weight and an English name.
    const poor = await p.evaluate(
      () =>
        [...BASIC, ...DISHES].filter((x) => {
          const o = portions(x);
          return o.length < 2 || !o[0][0] || o.some(([, g]) => !(g > 0 && g <= 600));
        }).length + Object.keys(PORTIONS).filter((n) => ![...BASIC, ...DISHES].some((x) => x.name === n)).length,
    );
    assert.equal(poor, 0);
    assert.deepEqual(
      await p.evaluate(() => {
        const all = [...Object.values(PORTIONS).flat(), ...KINDS.map((k) => [k[1], 10])];
        return [...new Set(all.map((u) => portion(u).replace(/ \(.*/, '')))].filter((t) => !lookup(t));
      }),
      [],
    );
    // Product: small pack whole, larger one offers the usual measure with the pack as an option.
    const of = (x) => p.evaluate((v) => portions(v).map((u) => u.join(' ').trim()), x);
    assert.deepEqual(await of({ name: 'Krém', kcal: 540, s: 350, pack: [350] }), ['100', 'porce 350']);
    assert.deepEqual(await of({ name: 'Tyčinka', pack: [45] }), ['balení 45', '100']);
    assert.deepEqual(await of({ name: 'Bílý jogurt selský', pack: [400] }), ['kelímek 150', '100', 'balení 400']);
    assert.deepEqual(await of({ name: 'Něco', s: 30, pack: [100, 20] }), ['kus 20', 'porce 30', 'balení 100', '100']);
    // A saved meal is logged with one tap and can be undone.
    const n = await p.locator('#logged li:not(.chod)').count();
    await p.click('#logged [data-ss]');
    await p.fill('#sd_name', 'Moje rychlovka');
    const size = await p.locator('#sd_list li').count();
    await p.click('#sf .main');
    await p.click('[data-hs=sets]');
    await p.click('[data-sa]');
    const total = (k) => p.waitForFunction((v) => document.querySelectorAll('#logged li:not(.chod)').length === v, k);
    await total(n + size);
    await p.click('#toast button');
    await total(n);
    await p.click('[data-hs=last]');
    // Large databases: a find is logged, saved to own foods and found directly next time.
    assert.match(await p.textContent('#res'), /Rohlík/);
    await p.fill('#q', 'ovesny napoj zkusebni');
    await p.click('#more');
    await p.waitForFunction(() => /Open Food Facts/.test(document.querySelector('#res').textContent));
    assert.match(await p.textContent('#res'), /Ovesny napoj zkusebni, Oatly/);
    assert.doesNotMatch(await p.textContent('#res'), /Bez hodnot/);
    await p.locator('#res li', { hasText: 'Oatly' }).locator('button').click();
    await p.click('#pf .main');
    await p.waitForFunction(() => /Oatly/.test(document.querySelector('#logged').textContent));
    await p.fill('#q', 'oatly zkusebni');
    await p.waitForFunction(() => /zkusebni, Oatly/.test(document.querySelector('#res').textContent));
    await p.fill('#q', '');

    const logged = (re) =>
      p.waitForFunction((s) => new RegExp(s).test(document.querySelector('#logged').textContent), re);
    await p.fill('#kttext', 'Tvaroh 300 kcal, Chléb 200 kcal');
    await p.click('#ktadd');
    await logged('Tvaroh z KT.*Chléb z KT|Chléb z KT.*Tvaroh z KT');
    assert.match(await p.textContent('body'), /Převzato 500 kcal, součet s Kalorickými tabulkami sedí/);
    await p.setInputFiles('#photo', path.join(os.tmpdir(), 'server-links.png'));
    await logged('Testovací miska');
    await p.fill('#food', 'ODHLASENO');
    await p.click('#addtext');
    await p.waitForFunction(() => /není přihlášený/.test(document.body.textContent));
    await p.setInputFiles('#bar', path.join(os.tmpdir(), 'server-links.png'));
    await p.waitForFunction(() => /Nalezeno v Open Food Facts/.test(document.querySelector('#n_msg').textContent));
    assert.equal(await p.inputValue('#n_name'), 'Nový výrobek, Značka');
    assert.equal(await p.inputValue('#n_ca'), '120');
    await p.click('#nd [data-x]');
    await p.fill('#q', '8590000000022');
    await p.click('[data-nc]');
    await p.waitForFunction(() => /v seznamu není/.test(document.querySelector('#n_msg').textContent));
    assert.equal(await p.inputValue('#n_kcal'), '');
    await p.click('#nd [data-x]');
    // InBody from a photo prefills the form, saved only after confirmation.
    const print = await b.newPage();
    await print.setContent('<h1>InBody</h1><p>Weight 61.5 kg</p>');
    const pdf = { name: 'vysledek.pdf', mimeType: 'application/pdf', buffer: await print.pdf() };
    await print.close();
    const ibSays = (re) =>
      p.waitForFunction((s) => new RegExp(s).test(document.querySelector('#ib_msg').textContent), re);
    await p.click('.tabs [data-t=telo]');
    await p.click('[data-b=inbody]');
    await p.setInputFiles('#ibshot', { name: 'x.docx', mimeType: 'application/msword', buffer: Buffer.from('x') });
    await ibSays('neumím');
    // JPG without a type, a long sheet is sent in two parts; an unreadable image and a signed-out Claude have their
    // own messages.
    const jpg = await p.evaluate(async () => {
      const c = document.createElement('canvas');
      c.width = 1640;
      c.height = 2310;
      return c.toDataURL('image/jpeg').split(',')[1];
    });
    await p.evaluate(() => {
      window.realAsk = sample;
      sample = {
        json: async (q, o) => {
          window.sent = o.images.length;
          throw { code: 'claude_login' };
        },
      };
    });
    await p.setInputFiles('#ibshot', { name: 'InBody.JPG', mimeType: '', buffer: Buffer.from(jpg, 'base64') });
    await ibSays('claude auth login');
    assert.equal(await p.evaluate(() => window.sent), 2);
    await p.setInputFiles('#ibshot', { name: 'foto.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('ftypheic') });
    await ibSays('HEIC');
    await p.evaluate(() => (sample = window.realAsk));
    const csv = Buffer.from('date,Weight(kg)\n20260115,61.5'),
      files = [
        { name: 'InBody.csv', mimeType: 'text/csv', buffer: csv },
        path.join(os.tmpdir(), 'server-links.png'),
        pdf,
      ];
    for (const f of files) {
      await p.evaluate(() => (document.querySelector('#i_w').value = ''));
      await p.setInputFiles('#ibshot', f);
      await p.waitForFunction(() => document.querySelector('#i_w').value === '61.5');
    }
    await ibSays('Opsáno');
    assert.equal(await p.inputValue('#i_bf'), '20');
    assert.equal(await p.inputValue('#i_visc'), '', 'nesmyslná hodnota se nepřevezme');
    await p.evaluate(() => (document.querySelector('#toast').hidden = true));
    await p.screenshot({ path: path.join(os.tmpdir(), 'v-inbody.png'), fullPage: true });
    await p.click('#ibf [type=submit]');
    await ibSays('přepočítaný');
    assert.match(await p.textContent('#ibnow'), /27,4 kg/);
    await p.click('[data-b=hand]');
    assert.equal(await p.inputValue('#s_w'), '61.5');
    assert.equal(await p.inputValue('#s_h'), '171');
    // InBody basal rate is the base of the goal, a nonsense value isn't used.
    assert.equal(await p.inputValue('#s_r'), '1433');
    const parts = await p.evaluate(() => {
      // Settings without the activity option (saved earlier) use 80 %.
      delete set.ak;
      draw();
      const t = target(now()),
        keep = set.r;
      set.r = 700;
      const odd = target(now());
      set.r = keep;
      // Activity counts at 80 %, fully only after switching. Daily movement always stays in the goal.
      set.ak = 1;
      const all = target(now());
      delete set.ak;
      if (Math.abs(t.ex - all.ex * 0.8) > 0.01 || all.base !== t.base || t.base <= t.rmr) throw Error('aktivita 80 %');
      return {
        rmr: t.rmr,
        base: t.base,
        n: set.n,
        ib: t.ib,
        odd: odd.ib,
        calc: document.querySelector('#calc').textContent,
      };
    });
    assert.equal(parts.rmr, 1433);
    assert(Math.abs(parts.base - 1433 * parts.n) < 0.01);
    assert(parts.ib && !parts.odd);
    assert.match(parts.calc, /z InBody 15\. 1\..*Běžný pohyb přes den.*Aktivita, o 20 % níž.*Cíl dne.*počítala celá/);
    await p.click('.tabs [data-t=dnes]');
    await p.locator('#calc').screenshot({ path: path.join(os.tmpdir(), 'v-calc.png') });
    await p.click('.tabs [data-t=telo]');
    // An older measurement goes only to history.
    await p.click('[data-b=inbody]');
    await p.fill('#i_date', '2025-12-01');
    await p.dispatchEvent('#i_date', 'change');
    await p.fill('#i_w', '62');
    assert(!(await p.isChecked('#ibuse')));
    await p.click('#ibf [type=submit]');
    await ibSays('nezměnil');
    assert.equal(await p.locator('#iblist li').count(), 2);
    assert.equal(await p.inputValue('#s_w'), '61.5');
    // Garmin weight is used only after a tap.
    await p.click('[data-b=garmin]');
    assert.match(await p.textContent('#gbody'), /60,4 kg/);
    await p.screenshot({ path: path.join(os.tmpdir(), 'v-garmin.png'), fullPage: true });
    await p.click('#guse');
    await p.waitForFunction(() => document.querySelector('#s_w').value === '60.4');

    // Calendar: plan, remind on Dnes, complete with a next date.
    await p.click('.tabs [data-t=kalendar]');
    await p.selectOption('#ck_t', 'blood');
    await p.selectOption('#ck_r', '3');
    await p.fill('#ck_n', 'feritin');
    await p.click('#ckf button');
    await p.waitForFunction(() => /Krevní odběr: feritin.*dnes/s.test(document.querySelector('#cknext').textContent));
    assert.equal(await p.locator('#calgrid .sel .plan').count(), 1);
    // Balance: food logged today, only a workout yesterday.
    const bt = (await p.textContent('#calbal')).replace(/\s/g, ' ');
    assert.match(bt, /Bilance zatím−[\d ]+ kcal.*Přijaté.*Celkové.*Aktivní kalorie \(Garmin\)910 kcal/);
    const [inn, all, bal] = await p.evaluate(() => {
      const b = balance(now());
      return [b.inn, target(now()).kcal, b.bal];
    });
    assert(Math.abs(inn - all - bal) < 0.01);
    assert.match(await p.textContent('#ballist'), /Kolo 80 min, vysoká intenzita \(tep 147\)/);
    assert.match(await p.textContent('#ballist'), /Běžky 42 min, intenzita neznámá.*bez jídla/s);
    await p.evaluate(() => (document.querySelector('#toast').hidden = true));
    await p.screenshot({ path: path.join(os.tmpdir(), 'v-kalendar.png'), fullPage: true });
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
    await p.click('.tabs [data-t=dnes]');
    assert.match(await p.textContent('#due'), /Krevní odběr: feritin, dnes/);
    // Simulation on the mountain: camp, climb, summit, flight and alcohol haze, nothing is saved.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    const before = await p.textContent('#of'),
      mode = () => p.getAttribute('#h_fig', 'data-mode'),
      slide = (id, v) =>
        p.evaluate(
          ([i, x]) => {
            const e = document.getElementById(i);
            e.value = x;
            e.dispatchEvent(new Event('input'));
          },
          [id, v],
        );
    await p.click('#simopen');
    const need = await p.evaluate(() => target(now()).kcal);
    for (const [share, m] of [
      [0.05, 'camp'],
      [0.6, 'climb'],
      [1, 'climb'],
      [1.3, 'fly'],
    ]) {
      await slide('simfood', need * share);
      assert.equal(await mode(), m, String(share));
      await p.screenshot({ path: path.join(os.tmpdir(), `v-hora-${share}.png`) });
    }
    assert.match(await p.textContent('#sub'), /letíš/);
    await p.screenshot({ path: path.join(os.tmpdir(), 'v-den.png') });
    // Without a choice, themes alternate by day.
    const order = await p.evaluate(() => [0, 1, 2, 3].map((n) => sceneOf(shift(now(), n))));
    assert.equal(new Set(order.slice(0, 3)).size, 3);
    assert.equal(order[0], order[3]);
    await p.click('[data-sc="1"]');
    assert.equal(await p.getAttribute('[data-sc="1"]', 'aria-pressed'), 'true');
    for (const alk of [0, 500]) {
      await slide('simalk', alk);
      await p.evaluate(() => scrollTo(0, 0));
      await p.screenshot({ path: path.join(os.tmpdir(), `v-maraton-${alk}.png`), fullPage: true });
    }
    await slide('simalk', 0);
    for (const i of [0, 1, 2]) {
      await p.evaluate((n) => {
        sim.scene = n;
        drawHero(true);
      }, i);
      for (const [width, height] of [
        [1200, 900],
        [390, 844],
      ]) {
        await p.setViewportSize({ width, height });
        for (const share of [0.05, 0.5, 1, 1.3]) {
          await slide('simfood', need * share);
          if (share === 0.5 && i) assert.match(await p.textContent('#km'), /km$/);
          if (share === 1) assert.equal(await p.textContent('#big'), i ? 'Cíl' : 'Vrchol');
          const [feet, tabs] = await p.evaluate(() => [
            document.querySelector('#h_fig').getBoundingClientRect().bottom,
            document.querySelector('.tabs').getBoundingClientRect().top,
          ]);
          assert(feet <= tabs + 2, `${i} ${width} ${share}: záložky zakrývají panáčka`);
        }
      }
      // Alcohol: the figure ages in steps and is young again without it.
      await slide('simfood', need * 0.4);
      for (const [alk, age] of [
        [100, '1'],
        [250, '2'],
        [500, '3'],
        [0, '0'],
      ]) {
        await slide('simalk', alk);
        assert.equal(await p.getAttribute('#h_fig', 'data-age'), age);
      }
    }
    await slide('simfood', need * 0.5);
    await slide('simalk', 400);
    assert(await p.isVisible('#alk'));
    await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(os.tmpdir(), 'v-hora-alk.png') });
    await p.click('#simclose');
    assert.equal(await p.textContent('#of'), before);
    // The avatar and theme chosen in Tělo are saved and used on Dnes and in the simulation.
    await p.click('.tabs [data-t=telo]');
    await p.click('[data-b=hand]');
    const ms = await p.evaluate(() => {
      const t = performance.now();
      scene = -1;
      lookDrawn = '';
      draw();
      return performance.now() - t;
    });
    assert(ms < 400, `překreslení trvá ${ms} ms`);
    if (process.env.TIMES) console.log('draw', Math.round(ms), 'ms');
    // Every avatar can be drawn in all poses and ages, and has a translated name.
    assert.deepEqual(
      await p.evaluate(() => {
        const bad = [];
        AVATARS.forEach((v, i) => {
          if (!EN[v.name]) bad.push(v.name);
          for (const pose of ['stand', 'cheer', 'walk', 'run', 'bike'])
            for (const age of [0, 1, 2, 3])
              if (/NaN|undefined/.test(person(i, age, pose, 4))) bad.push([v.name, pose, age]);
        });
        return bad;
      }),
      [],
    );
    await p.click('[data-av="2"]');
    await p.waitForSelector('[data-av="2"][aria-pressed=true]');
    await p.click('[data-look="2"]');
    await p.waitForSelector('[data-look="2"][aria-pressed=true]');
    await p.evaluate(() => (document.querySelector('#toast').hidden = true));
    await p.screenshot({ path: path.join(os.tmpdir(), 'v-look.png'), fullPage: true });
    assert.deepEqual(await p.evaluate(() => [sceneOf(now()), sceneOf(shift(now(), 1)), look.av]), [2, 2, 2]);
    // Without settings the simulation uses a sample goal.
    await p.evaluate(() => {
      window.keep = set;
      set = null;
      draw();
    });
    await p.click('#trylook');
    assert.match(await p.textContent('#of'), /^Ukázka: /);
    await slide('simfood', 1200);
    assert.equal(await mode(), 'climb');
    await p.click('#simclose');
    await p.evaluate(() => {
      set = window.keep;
      draw();
    });
    await p.click('.tabs [data-t=telo]');
    await p.click('.tabs [data-t=dnes]');
    await p.evaluate(() => scrollTo(0, 0));
    await p.screenshot({ path: path.join(os.tmpdir(), 'v-dnes.png') });
    await p.click('.tabs [data-t=telo]');
    await p.click('#trylook');
    assert.equal(await p.getAttribute('[data-sc="2"]', 'aria-pressed'), 'true');
    await p.click('#simclose');
    const alk = await p.evaluate(() =>
      [
        { name: 'Pivo', kcal: 215, c: 17.5, p: 2.5, f: 0 },
        { name: 'Pivo nealkoholické', kcal: 105, c: 25, p: 2, f: 0 },
        { name: 'Hroznové víno', kcal: 69, c: 18, p: 0.7, f: 0.2 },
        { name: 'Svíčková', kcal: 600, c: 20, p: 20, f: 10 },
      ].map((m) => Math.round(alcoholOf(m))),
    );
    assert.deepEqual(alk, [135, 0, 0, 0]);
    await p.click('#due button');
    await p.click('#cknext [data-ckdone]');
    await p.fill('#cd_res', 'v normě');
    await p.click('#cdf [type=submit]');
    await p.waitForFunction(() => /hotovo: v normě/.test(document.querySelector('#callist').textContent));
    assert.equal(await p.locator('#cknext li').count(), 1);
    assert(await p.isHidden('#due'));
    // A check-up done early is recorded for today.
    await p.evaluate(() =>
      put('checks', 'early', { date: shift(now(), 1), type: 'dxa', note: '', rep: 0, done: false }),
    );
    await p.click('#cknext [data-ckdone="early"]');
    assert.equal(await p.inputValue('#cd_date'), await p.evaluate(() => now()));
    await p.click('#cdf [type=submit]');
    await p.waitForFunction(() => checks.find((c) => c.id === 'early').date === now());
    // A plan counted in the total also shows in the calendar, deleting it can be undone.
    await p.evaluate(() => put('plans', 'pl', { date: now(), g: 'run', min: 45 }));
    for (const id of ['#callist', '#ballist'])
      await p.waitForFunction((q) => /45 min, v plánu, asi/.test(document.querySelector(q).textContent), id);
    await p.click('.tabs [data-t=trenink]');
    await p.click('[data-pd="pl"]');
    await p.waitForFunction(() => !plans.length);
    await p.click('#toast button');
    await p.waitForFunction(() => plans.length === 1);
    await p.evaluate(() => del('plans', 'pl'));
    // Search: other word forms, synonyms, Czech dishes and a combined dish by parts.
    await p.evaluate(() => shop());
    const top = (q) => p.evaluate((t) => search(t).map((x) => x.name), q);
    for (const [q, want] of [
      ['vajíčka', 'Vejce'],
      ['míchaná vajíčka', 'Míchaná vejce'],
      ['2 rohlíky', 'Rohlík, bílé pečivo'],
      ['guláš', 'Guláš hovězí'],
      ['kapr', 'Kapr, pečený'],
      ['slivovice', 'Destilát (vodka, rum, gin, whisky)'],
    ])
      assert.equal((await top(q))[0], want, q);
    assert.match((await top('těstoviny s tuňákem')).join(), /Těstoviny, vařené.*Tuňák/);
    assert.deepEqual(await top('xyzxyz'), []);
    assert.equal(await p.evaluate(() => DISHES.length === DISH.length), true);
    assert(
      await p.evaluate(() => {
        const x = search('svařák')[0];
        return alcoholOf(scale(x, 200)) > 100;
      }),
      'svařák se počítá jako alkohol',
    );
    // Over a third of energy from alcohol: coffin and Grim Reaper at the end, enough food removes them.
    const only = await p.evaluate(() => {
      const keep = meals,
        d = day,
        m = (name, kcal, c) => ({ id: name, date: now(), name, kcal, c, p: 0, f: 0 });
      day = now();
      const look = () => {
        drawHero(true);
        return [$('big').textContent, $('h_end').style.display, $('h_fig').style.display];
      };
      const out = [];
      meals = [m('Vodka', 9000, 0)];
      const cls = balCls(balance(now()), now());
      if (cls === 'yes') throw Error('den jen z alkoholu není pokrytý');
      meals = [m('Pivo', 2000, 160), m('Vodka', 4000, 0), m('Káva', 2, 0)];
      out.push(look());
      meals = [m('Pivo', 400, 32)];
      out.push(look().slice(1));
      meals = [m('Vodka', 4000, 0), m('Guláš', 600, 20)];
      out.push(look().slice(1));
      meals = [m('Guláš', 9000, 20)];
      out.push(look().slice(1));
      // The limit is a third of energy eaten: exactly a third not yet, just above it yes.
      meals = [m('Vodka', 3000, 0), m('Guláš', 6000, 20)];
      out.push(look().slice(1));
      meals = [m('Vodka', 3100, 0), m('Guláš', 6000, 20)];
      out.push(look().slice(1));
      // Beer counts whole with its sugar, juice and milk don't.
      meals = [m('Pivo', 200, 20), m('Guláš', 350, 20)];
      out.push(look().slice(1));
      meals = [m('Džus', 500, 120), m('Mléko', 500, 40), m('Rohlík', 200, 40)];
      out.push(look().slice(1));
      meals = keep;
      day = d;
      drawHero(true);
      return out;
    });
    assert.deepEqual(only, [
      ['Konec', '', 'none'],
      ['', ''],
      ['', 'none'],
      ['none', ''],
      ['none', ''],
      ['', 'none'],
      ['', ''],
      ['none', ''],
    ]);
    // Own food: impossible nutrients are refused, mismatched calories need confirmation.
    await p.evaluate(() => openNew(''));
    for (const [k, v] of Object.entries({ name: 'Zkouška', kcal: 100, c: 90, p: 90, f: 90 }))
      await p.fill('#n_' + k, String(v));
    await p.click('#nf .main');
    assert.match(await p.textContent('#n_msg'), /270 g/);
    for (const k of ['p', 'f']) await p.fill('#n_' + k, '0');
    await p.click('#nf .main');
    assert.match(await p.textContent('#n_msg'), /ulož znovu/);
    await p.click('#nf .main');
    await p.waitForFunction(() => !document.querySelector('#nd').open);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.click('.tabs [data-t=kalendar]');
    assert.deepEqual(
      await p.evaluate(() => [addMonths('2026-11-30', 3), addMonths('2026-01-31', 1), addMonths('2026-12-31', 12)]),
      ['2027-02-28', '2026-02-28', '2027-12-31'],
    );
    await p.click('.tabs [data-t=trenink]');
    await p.press('#city', 'Enter');
    const wxText = (re) =>
      p.waitForFunction((s) => new RegExp(s).test(document.querySelector('#weather').textContent), re);
    await wxText('Počasí Praha: -4 až 1 °C, sněžení, srážky 2,4 mm, vítr do 18 km/h');
    assert(await p.isVisible('#wxom'));
    await p.evaluate(() => $('openlinks').click());
    assert.match(await p.textContent('#links'), /Open-Meteo.*Nalezen v tomto počítači/s);
    await p.screenshot({ path: path.join(os.tmpdir(), 'server-links2.png') });
    await p.click('#links [data-x]');
    await p.fill('#city', 'Nikde');
    await p.press('#city', 'Enter');
    await wxText('nenašla');

    assert.equal((await fetch(root + '/api/docs')).status, 403, 'bez hlavičky aplikace');
    assert.equal((await fetch(root + '/..%2fpackage.json')).status, 404, 'soubory mimo aplikaci');
    const evil = await new Promise((ok) =>
      http.get({ port, host: '127.0.0.1', path: '/api/docs', headers: { host: 'evil.test', 'x-app': '1' } }, (r) =>
        ok(r.statusCode),
      ),
    );
    assert.equal(evil, 403, 'cizí doména');
    assert(!(await (await fetch(root + '/api/garmin', { headers: { 'x-app': '1' } })).text()).includes(KEY));
    assert.equal(fs.statSync(path.join(dir, 'keys.json')).mode & 0o777, 0o600);

    // English: no Czech text left on any tab, the choice survives a reload and saved data don't change.
    const stored = await p.evaluate(() => JSON.stringify(meals)),
      leftovers = () =>
        p.evaluate(() => {
          const own = /Kalorické tabulky|Přepnout do češtiny|Rohlík \(|Zkouška|Chléb z KT|Testovací miska|v normě/,
            out = [],
            w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (w.nextNode()) {
            const e = w.currentNode.parentElement;
            if (!e.closest('script,style,[translate=no]')) out.push(w.currentNode.data);
          }
          document
            .querySelectorAll('*')
            .forEach((e) => ATTRS.forEach((x) => e.hasAttribute(x) && out.push(e.getAttribute(x))));
          return out.filter((t) => CZECH.test(t) && !own.test(t));
        });
    await p.evaluate(() => $('lang').click());
    for (const t of ['dnes', 'jidlo', 'trenink', 'telo', 'kalendar', 'vyvoj', 'motivace']) {
      await p.click(`.tabs [data-t=${t}]`);
      await p.waitForTimeout(60);
      {
        const l = await leftovers();
        assert.equal(l.length, 0, 'nepřeložené na ' + t + ': ' + l.join(' | '));
      }
    }
    assert.match(await p.textContent('.tabs'), /Today.*Food.*Activity.*Body.*Calendar.*Progress.*Rewards/);
    assert.equal((await top('egg'))[0], 'Vejce');
    assert.equal((await top('beer'))[0], 'Pivo');
    assert.equal(await p.evaluate(() => alcoholOf({ name: 'Beer', kcal: 215, c: 17, p: 2, f: 0 }) > 100), true);
    assert.equal(
      await p.evaluate(() => english('Uloženo: 4 z 10, koleno. Tohle místo dnes nezatěžuj a ozvi se fyzioterapii.')),
      'Saved: 4 out of 10, koleno. Do not load this area today and contact your physiotherapist.',
    );
    await p.reload();
    await p.waitForFunction(
      () => document.querySelector('[data-t=trenink]').textContent === 'Activity' && look.lang === 'en',
    );
    assert.equal(await p.evaluate(() => JSON.stringify(meals)), stored);
    await p.evaluate(() => $('lang').click());
    await p.waitForFunction(() => look.lang === 'cs');
    assert.match(await p.textContent('.tabs'), /Dnes.*Jídlo.*Aktivita.*Tělo.*Kalendář.*Vývoj.*Motivace/);
    assert.match(await p.textContent('#calc'), /Cíl dne/);

    // History: older records load on demand, and an edit doesn't round what wasn't changed.
    await p.evaluate(async () => {
      for (const [i, n] of [75, 200, 300].entries())
        await put('meals', 'old' + i, {
          date: shift(now(), -n),
          meal: 'ob',
          name: 'Staré jídlo',
          g: 100,
          kcal: 1000,
          c: 100,
          p: 50,
          f: 40,
          b1: 0.04,
        });
    });
    const olds = () => p.evaluate(() => meals.filter((m) => m.name === 'Staré jídlo').length);
    assert.equal(await olds(), 0);
    await p.click('.tabs [data-t=vyvoj]');
    await p.click('[data-tr="90"]');
    await p.waitForFunction(() => meals.some((m) => m.id === 'old0'));
    assert.equal(await p.locator('#days button').count(), 13);
    await p.click('[data-tr="365"]');
    await p.waitForFunction(() => meals.some((m) => m.id === 'old2'));
    assert.equal(await p.locator('#days button').count(), 12);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/rok.png' });
    await p.evaluate(() => document.querySelector(`[data-mon="${shift(now(), -200).slice(0, 7)}"]`).click());
    await p.evaluate(() => calGo(shift(now(), -200)));
    assert.match(await p.textContent('#calmeals'), /Staré jídlo/);
    await p.locator('#calmeals').scrollIntoViewIfNeeded();
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/den.png' });
    await p.click('#calopen');
    assert.match(await p.textContent('#meals'), /Staré jídlo/);
    await p.evaluate(() => {
      day = now();
      go();
    });
    await p.evaluate(() => openEd(meals.find((m) => m.id === 'old0')));
    await p.click('#edf .main');
    await p.waitForFunction(() => !document.querySelector('#ed').open);
    assert.equal(await p.evaluate(() => meals.find((m) => m.id === 'old0').b1), 0.04);
    await p.click('.tabs [data-t=dnes]');

    srv.kill();
    await new Promise((ok) => srv.once('exit', ok));
    srv = await start();
    await p.goto(root, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => /Rohlík/.test(document.querySelector('#meals').textContent));
    await p.evaluate(() => $('openlinks').click());
    await stat('^Připojeno');
    await p.click('#gforget');
    await stat('Vlož klíč');
    assert(!fs.readFileSync(path.join(dir, 'keys.json'), 'utf8').includes(KEY));
    console.log('Server OK');
  } finally {
    await b.close();
    srv.kill();
    fake.close();
    meteo.close();
    fs.rmSync(dir, { recursive: true });
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
