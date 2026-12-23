// Propojení s Garminem: sledování odmítnuté, povolení tlačítkem, uložená data po dalším otevření.
const { chromium } = require('playwright-core'),
  assert = require('assert'),
  fs = require('fs'),
  path = require('path');
const mock = (saved) => {
  const d = new Date(),
    k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const S = { 'data/users/u1/lists/settings/main': { w: 60, h: 170, a: 30, s: 'f', bf: 20, n: 1.5, b: 0 } };
  if (saved)
    S['data/users/u1/lists/garmin/last'] = {
      acts: [{ date: k, time: '06:00', g: 'run', min: 30, kcal: 300 }],
      well: { [k]: { sleep: '7 h 01 min', hrv: 30, rhr: 50 } },
      at: Date.now() - 36e5,
    };
  window.S = S;
  const doc = (p) => ({
    set: async (v) => void (S[p] = v),
    delete: async () => {},
    onSnapshot: (f) => setTimeout(() => f({ exists: p in S, data: () => S[p], metadata: { fromCache: false } })),
  });
  const collection = () => {
    const o = { onSnapshot: (f) => setTimeout(() => f({ docs: [] })) };
    o.where = () => o;
    return o;
  };
  const mcp = {
    watchTool: (s, t, i, h) => setTimeout(() => h({ type: 'error', error: { code: 'approval_required' } }), 30),
    callTool: async (s, t) => ({
      payload: window.EMPTY
        ? 'Total: 0 activities found.'
        : t === 'list_activities'
          ? `${k} 07:33 — SKATE_SKIING_WS — "Běžky – bruslení" — 42:20 min — 9.3 km — D+ 137 m — 315 kcal — summaryId: 1`
          : `| ${k} | 8h12 | 1h02 | 1h52 | 0h46 | 80 (good) | 24 | 42 | 53 bpm | 24 / 85 | +36 / −26 | 6055 |`,
    }),
  };
  window.claude = { use: async (n) => ({ db: { doc, collection }, mcp, user: { id: async () => 'u1' } })[n] || null };
};
(async () => {
  const srv = require('http')
    .createServer((q, r) => {
      const f = path.join(__dirname, '../app', q.url === '/' ? 'index.html' : q.url);
      if (!fs.existsSync(f)) return r.writeHead(404).end();
      const type = { json: 'application/json', js: 'text/javascript', css: 'text/css' }[f.split('.').pop()];
      r.setHeader('content-type', type || 'text/html');
      r.end(fs.readFileSync(f));
    })
    .listen(8124);
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
  await Promise.all(
    [false, true].map(async (saved) => {
      const p = await b.newPage({ viewport: { width: 390, height: 844 } });
      p.on('pageerror', (e) => assert.fail(e));
      p.setDefaultTimeout(5000);
      await p.addInitScript(mock, saved);
      await p.goto('http://localhost:8124/', { waitUntil: 'domcontentloaded' });
      await p.waitForTimeout(400);
      await p.evaluate(() => $('openlinks').click());
      const stat = () => p.innerText('#links .gstat');
      assert.match(await stat(), /potřebuje tvoje povolení/);
      if (saved) {
        assert.match(await stat(), /^Data uložená/);
        assert.match(await p.textContent('#acts'), /Běh, 30 min/);
      }
      await p.screenshot({ path: `/tmp/links${saved}.png` });
      await p.evaluate(() => (window.EMPTY = true));
      await p.click('#links [data-garmin]');
      await p.waitForTimeout(200);
      assert.match(await stat(), /neposlal žádný trénink/);
      if (saved) assert.match(await p.textContent('#acts'), /Běh, 30 min/);
      await p.evaluate(() => (window.EMPTY = false));
      await p.click('#links [data-garmin]');
      await p.waitForTimeout(200);
      assert.match(await stat(), /^Připojeno/);
      assert.match(await p.textContent('#acts'), /Běžky, 42 min/);
      assert.match(await p.textContent('#rec'), /8 h 12 min/);
      assert.equal(await p.evaluate(() => S['data/users/u1/lists/garmin/last'].acts[0].g), 'ski');
      await p.click('#links [data-t=jidlo]');
      assert(await p.isVisible('#q'));
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
    }),
  );
  await b.close();
  srv.close();
  console.log('Garmin OK');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
