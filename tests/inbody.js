// InBody reading on the phone with an invented sheet: photo, PDF with text and CSV. No Claude, no third-party
// servers.
const { chromium } = require('playwright-core'),
  { execFileSync } = require('child_process'),
  assert = require('assert'),
  fs = require('fs'),
  http = require('http'),
  os = require('os'),
  path = require('path');
const dist = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'inbody-')), 'dist');
execFileSync('node', [path.join(__dirname, '../scripts/build_cloud.js')], { env: { ...process.env, DIST: dist } });
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => {
  const f = path.join(dist, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]);
  if (!f.startsWith(dist) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }).end(fs.readFileSync(f));
});
// Invented person: 61.2 kg, fat 13.5 kg, basal rate for 47.7 kg fat-free mass 1400 kcal.
const row = (...c) => '<tr>' + c.map((x) => `<td>${x}</td>`).join('') + '</tr>',
  SHEET = `<body style="font:26px Arial;margin:50px;width:1300px;color:#111;background:#fff"><h1>InBody</h1>
<p>ID 0001 &nbsp; Výška 168cm &nbsp; Věk 29 &nbsp; Pohlaví Žena &nbsp; Datum 2026.10.05. 08:15</p>
<table cellpadding="12" style="font-size:28px">${row('Celková Tělesná Voda (L)', '35,1', '( 29,9~36,5 )')}${row('Bílkovina (kg)', '9,4', '( 8,0~9,8 )')}${row('Minerály (kg)', '3,21', '( 2,77~3,39 )')}${row('Množství Tělesného Tuku (kg)', '13,5', '( 11,7~18,8 )')}${row('Hmotnost (kg)', '61,2', '( 50,0~67,6 )')}</table>
<p>Hmotnost Kosterních Svalů (kg) &nbsp; 26,2</p><p>Procento tělesného tuku (%) &nbsp; 22,1</p>
<p>Bazální Metabolická Míra 1400 kcal ( 1290~1500 )</p><p>Úroveň útrobního tuku 4 ( 1~9 )</p><p>Výsledek InBody 76/100 Bodů</p></body>`,
  WANT = {
    date: '2026-10-05',
    w: '61.2',
    bf: '22.1',
    fat: '13.5',
    water: '35.1',
    prot: '9.4',
    min: '3.21',
    bmr: '1400',
  };
(async () => {
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${srv.address().port}/`,
    b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' }),
    errors = [],
    hosts = new Set();
  try {
    const s = await b.newPage({ viewport: { width: 1400, height: 1000 } });
    await s.setContent(SHEET);
    const pdf = await s.pdf({ width: '1400px', height: '1100px', printBackground: true });
    // Photo: slightly rotated, shaded, lower contrast.
    await s.evaluate(() => {
      document.documentElement.style.background = '#777';
      document.body.style.cssText += ';transform:rotate(1.2deg);filter:contrast(.8) blur(.4px)';
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div style="position:fixed;inset:0;background:linear-gradient(100deg,#0000,#0007)"></div>',
      );
    });
    const jpg = await s.screenshot({ type: 'jpeg', quality: 80 });
    if (process.env.SHOTS) fs.writeFileSync(process.env.SHOTS + '/inbody.jpg', jpg);
    const csv =
      '\ufeffDate,Weight(kg),Skeletal Muscle Mass(kg),Body Fat Mass(kg),Percent Body Fat(%),Basal Metabolic Rate(kcal),Total Body Water(L),Protein(kg),Mineral(kg)\n' +
      '20260801081500,62.0,25.9,14.2,22.9,1402,34.9,9.3,3.2\n20261005081500,61.2,26.2,13.5,22.1,1400,35.1,9.4,3.21\n';
    await Promise.all(
      [
        ['list.jpg', 'image/jpeg', jpg],
        // No extension or type, as phones sometimes send it.
        ['InBody', '', jpg],
        ['list.pdf', 'application/pdf', pdf],
        ['list.csv', 'text/csv', Buffer.from(csv)],
      ].map(async ([name, mimeType, buffer]) => {
        const p = await b.newPage({ viewport: { width: 390, height: 844 } });
        p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
        p.on('request', (q) => hosts.add(new URL(q.url()).host));
        await p.goto(url, { waitUntil: 'domcontentloaded' });
        await p.waitForSelector('#login[open]');
        await p.evaluate(() => {
          document.querySelector('#login').close();
          show('telo');
          document.querySelector('[data-b=inbody]').click();
        });
        assert(await p.isVisible('label:has(#ibshot)'), 'tlačítko na soubor je v telefonu vidět');
        await p.setInputFiles('#ibshot', { name, mimeType, buffer });
        await p.waitForFunction(
          () => /Opsáno|nenašla|nepodařilo/.test(document.querySelector('#ib_msg').textContent),
          null,
          { timeout: 70000 },
        );
        const got = await p.evaluate(
          (ks) => Object.fromEntries(ks.map((k) => [k, document.querySelector('#i_' + k).value])),
          Object.keys(WANT),
        );
        assert.deepEqual(got, WANT, name + ' ' + (await p.textContent('#ib_msg')));
        // A damaged or unknown image and a foreign format say what to do.
        if (name === 'list.pdf')
          for (const [bytes, say] of [
            ['\0\0\0\x18ftypheic0000', /ulož ho jako JPG/i],
            ['PK\x03\x04 neznámý', /Tenhle formát přečíst neumím/],
          ]) {
            await p.setInputFiles('#ibshot', { name: 'soubor', mimeType: '', buffer: Buffer.from(bytes, 'latin1') });
            await p.waitForFunction(
              (r) => new RegExp(r, 'i').test(document.querySelector('#ib_msg').textContent),
              say.source,
            );
          }
        // Unrelated text must not fill anything.
        if (name === 'list.csv') {
          await p.evaluate(() => document.querySelector('#ibf').reset());
          await p.setInputFiles('#ibshot', { name: 'x.csv', mimeType, buffer: Buffer.from('a,b\n1,2\n') });
          await p.waitForFunction(() => /nenašla/.test(document.querySelector('#ib_msg').textContent));
        }
        if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
      }),
    );
    assert.deepEqual(errors, []);
    // The file goes nowhere: everything loads from the app.
    assert.deepEqual([...hosts], [new URL(url).host]);
    console.log('InBody OK');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await b.close();
    srv.close();
  }
})();
