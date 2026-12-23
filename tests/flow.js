const assert = require('assert');
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
  const mock = () => {
    const k = (d) => {
      const x = new Date(Date.now() - d * 864e5);
      return (
        x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')
      );
    };
    const S = {},
      subs = [];
    const fire = () => subs.forEach((f) => f());
    const doc = (p) => ({
      set: async (v) => {
        if (p.split('/').length % 2) throw Error('path ' + p);
        S[p] = v;
        fire();
      },
      delete: async () => {
        delete S[p];
        fire();
      },
      onSnapshot(f) {
        const r = () => f({ exists: p in S, data: () => S[p], metadata: { fromCache: false } });
        subs.push(r);
        setTimeout(r);
      },
    });
    const db = {
      doc,
      collection: (p) => {
        const o = {
          onSnapshot(f) {
            const r = () =>
              f({
                docs: Object.keys(S)
                  .filter((x) => x.startsWith(p + '/'))
                  .map((x) => ({ id: x.split('/').pop(), data: () => S[x] })),
              });
            subs.push(r);
            setTimeout(r);
          },
        };
        o.where = () => o;
        return o;
      },
    };
    const sample = async () => ({ text: 'Varianta 1' });
    sample.json = async (q) => {
      window.Q = q;
      if (q.includes('Garmin Connect'))
        return [
          { start: k(98), end: k(94) },
          { start: k(68), end: null },
          { start: k(40), end: k(36) },
          { start: k(11), end: k(7) },
        ];
      if (q.includes('Kalorické tabulky'))
        return {
          total: 900,
          items: [
            { name: 'Chléb 100 g', g: 100, kcal: 250, c: 50, p: 8, f: 1 },
            { name: 'Oběd', g: 400, kcal: q.includes('jen polovina') ? 200 : 650, c: 70, p: 30, f: 20 },
          ],
        };
      if (q.includes('Najdi na webu výživové'))
        return [
          { name: 'Zkušební burger', url: 'https://www.example.com/a', kcal: 250, c: 25, p: 13, f: 10 },
          { name: 'Nesmysl', url: 'https://www.example.com/b', kcal: 50, c: 60, p: 30, f: 30 },
          { name: 'Bez zdroje', url: '', kcal: 250, c: 25, p: 13, f: 10 },
        ];
      return q.includes('obal potraviny')
        ? { name: 'Testovka', kcal: 200, c: 20, p: 10, f: 8.5, ca: null, fe: null }
        : q.includes('Rozlož')
          ? [
              { name: 'Rýže', g: 250, id: 1 },
              { name: 'Omáčka <i>', g: 100, id: null, kcal: 120, c: 5, p: 3, f: 10, ca: 20, fe: 0.5 },
            ]
          : [];
    };
    sample.limits = async () => ({ images: true, webSearch: true });
    const mcp = {
      watchTool(s, t, i, h) {
        setTimeout(() =>
          h({
            type: 'data',
            result: {
              payload:
                t == 'list_activities'
                  ? `${k(0)} 07:33 — INDOOR_CYCLING — "Jízda" — 80:27 min — 37.5 km — avg HR 147 bpm — 662 kcal — summaryId: 1\n${k(0)} 10:12 — INDOOR_CLIMBING — "Indoor Climbing" — 86:21 min — avg HR 90 bpm — D+ 4 m — 47 kcal — summaryId: 2`
                  : `| Day |\n|---|\n` +
                    [0, 1, 2, 3, 4, 5, 6]
                      .map(
                        (d) =>
                          `| ${k(d)} | 8h12 | 1h02 | 1h52 | 0h46 | 80 (good) | ${24 + d} | 42 | 53 bpm | 24 / 85 | +36 / −26 | 6055 |`,
                      )
                      .join('\n'),
            },
          }),
        );
      },
    };
    window.S = S;
    window.claude = { use: async (n) => ({ db, sample, mcp, user: { id: async () => 'u1' } })[n] };
  };
  const srv = require('http')
    .createServer((q, r) => {
      const f = require('path').join(__dirname, '../app') + (q.url === '/' ? '/index.html' : q.url);
      try {
        const b = require('fs').readFileSync(f);
        r.setHeader(
          'content-type',
          { json: 'application/json', js: 'text/javascript', css: 'text/css' }[f.split('.').pop()] || 'text/html',
        );
        r.end(b);
      } catch (e) {
        r.statusCode = 404;
        r.end();
      }
    })
    .listen(8123);
  await Promise.all(
    [
      [1600, 1000, 'light'],
      [390, 844, 'dark'],
    ].map(async ([w, h, s]) => {
      const L = { push: (x) => console.log(s, x), join: () => '' };
      const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: s });
      p.on('pageerror', (e) => L.push('ERR ' + e.message));
      p.setDefaultTimeout(4000);
      await p.route('**/cdn.jsdelivr.net/**', (r) =>
        r.fulfill({
          path: __dirname + '/../node_modules/@zxing/library/umd/index.min.js',
          contentType: 'text/javascript',
        }),
      );
      await p.addInitScript(mock);
      await p.goto('http://localhost:8123/', { waitUntil: 'domcontentloaded' });
      await p.waitForTimeout(400);
      await p.evaluate(() => {});
      await p.click('#firstset');
      for (const [i, v] of [
        ['w', '60'],
        ['h', '170'],
        ['a', '30'],
        ['bf', '20'],
      ])
        await p.fill('#s_' + i, v);
      await p.selectOption('#s_s', 'f');
      await p.click('#setf [type=submit]');
      await p.click('.tabs [data-t=dnes]');
      await p.waitForTimeout(200);
      const sh = async (n) => {
        await p.evaluate(() => {
          scrollTo(0, 0);
          document.querySelector('#toast').hidden = true;
        });
        await p.screenshot({ path: '/tmp/' + s + n + '.png', fullPage: true });
      };
      const res = () => p.innerText('#res'),
        pl = () => p.evaluate(() => document.querySelector('#sum').innerText.replace(/\n+/g, ' ')),
        W = (t) => p.waitForTimeout(t);
      await p.click('#dnes [data-t=jidlo]');
      await p.fill('#q', 'tvaroh polot');
      await W(900);
      L.push('SEARCH ' + (await res()).replace(/\n/g, ' | ').slice(0, 330));
      if (s == 'light') await p.screenshot({ path: '/tmp/s.png' });
      await p.fill('#q', 'rohlik');
      await W(400);
      L.push('ROHLIK ' + (await res()).split('\n')[0]);
      await p.fill('#q', 'quail');
      await W(400);
      await p.click('#more');
      await W(1500);
      L.push('ONLINE ' + (await res()).replace(/\n/g, ' | '));
      assert.match(await res(), /Zkušební burger[^]*Zdroj: example.com[^]*Zdroj: USDA/);
      assert.doesNotMatch(await res(), /Nesmysl|Bez zdroje/);
      if (s == 'light') await p.screenshot({ path: '/tmp/online.png' });
      await p.fill('#q', '8593803614014');
      await W(400);
      await p.click('[data-h]');
      await p.selectOption('#p_unit', 'g');
      await p.fill('#p_n', '200');
      L.push('PICK ' + (await p.innerText('#p_name')) + ' ' + (await p.innerText('#p_sum')));
      if (s == 'dark') await p.screenshot({ path: '/tmp/d.png' });
      await p.click('#pf .main');
      await W(300);
      L.push('LEFT ' + (await p.innerText('#left')));
      await p.click('.tabs [data-t=dnes]');
      L.push('NUT ' + (await p.innerText('#nuts')).replace(/\n/g, ' '));
      await p.click('.tabs [data-t=jidlo]');
      await p.setInputFiles('#bar', __dirname + '/ean.png');
      await W(2500);
      L.push('SCAN ' + (await p.innerText('#p_name')));
      await p.click('#pd [data-x]');
      await p.setInputFiles('#bar', __dirname + '/unk.png');
      await W(2500);
      L.push('UNK ' + (await p.inputValue('#n_code')) + ' ' + (await p.innerText('#n_msg')));
      await p.setInputFiles('#etik', __dirname + '/ean.png');
      await W(500);
      L.push('LABEL ' + (await p.inputValue('#n_kcal')) + ' ' + (await p.inputValue('#n_name')));
      await p.click('#nf .main');
      await W(300);
      L.push('CHOOSE ' + (await p.innerText('#p_name')));
      await p.click('#pf .main');
      await W(300);
      await p.setInputFiles('#photo', __dirname + '/ean.png');
      await W(700);
      L.push('PHOTO ' + (await p.innerText('#logged')).replace(/\n/g, ' '));
      L.push((await p.innerText('#foodmsg')) + ' BASIC ' + (await p.evaluate(() => window.Q?.length)));
      await p.click('#logged li:not(.chod) >> nth=2 >> [data-e]');
      await p.fill('#e_g', '500');
      L.push('EDIT ' + (await p.inputValue('#e_kcal')));
      await p.click('#edf .main');
      await W(200);
      L.push(await pl());
      await p.fill('#kttext', 'Chléb 100 g 250 kcal, jen polovina');
      await p.click('#ktadd');
      await W(400);
      L.push('KT ' + (await p.innerText('#foodmsg')));
      await p.setInputFiles('#shot', __dirname + '/ean.png');
      await W(900);
      L.push('KT2 ' + (await p.innerText('#foodmsg')) + ' ' + (await p.locator('#logged li').count()));
      await p.fill('#q', '');
      await sh('J');
      await p.click('.tabs [data-t=dnes]');
      await p.click('[data-n="1"]');
      L.push('MICRO ' + (await p.innerText('#nuts')).replace(/\n/g, ' '));
      await p.click('[data-q]');
      await W(200);
      await p.click('[data-n="0"]');
      await sh('D');
      await p.click('.tabs [data-t=trenink]');
      await sh('T');
      await p.click('.tabs [data-t=telo]');
      await p.click('[data-b=garmin]');
      L.push('CY0 ' + (await p.innerText('#cymsg')));
      await p.setInputFiles('#cyshot', __dirname + '/ean.png');
      await W(600);
      L.push(
        'CY ' +
          (await p.innerText('#cymsg')) +
          ' | ' +
          (await p.innerText('#cystat')) +
          ' | ' +
          (await p.innerText('#lens')).replace(/\n/g, ' '),
      );
      await sh('B');
      await p.click('#cymore summary');
      await p.click('[data-cd]');
      await W(200);
      L.push('CYdel ' + (await p.innerText('#cymsg')));
      await p.click('.tabs [data-t=vyvoj]');
      await sh('P');
      await p.click('[data-day]:nth-last-child(2)');
      L.push('DAY ' + (await p.innerText('#title')) + ' ' + (await p.evaluate(() => location.hash)));
      await p.evaluate(() => (location.hash = 'cyklus'));
      await W(100);
      L.push('OLD ' + (await p.isVisible('#telo')));
      L.push('w' + (await p.evaluate(() => document.documentElement.scrollWidth)));
    }),
  );
  srv.close();
  await b.close();
})();
