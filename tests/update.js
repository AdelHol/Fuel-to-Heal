// Přechod na novou verzi: server drží soubory 10 minut v paměti prohlížeče jako GitHub Pages.
// OLD=složka spustí přechod z jiného sestavení, jinak se přechází mezi dvěma kopiemi dist/.
const { chromium } = require('playwright'),
  assert = require('assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  http = require('http'),
  dist = path.join(__dirname, '../dist'),
  TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' };
// Kopie sestavení s jiným názvem v titulku a jiným číslem verze.
function copy(name) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'verze-')),
    edit = (f, a, b) => fs.writeFileSync(path.join(d, f), fs.readFileSync(path.join(d, f), 'utf8').replace(a, b));
  fs.cpSync(dist, d, { recursive: true });
  edit('js/core.js', /^/, `window.VER='${name}';`);
  edit('index.html', /name="version" content="\w+"/, `name="version" content="${name}"`);
  edit('sw.js', /const CACHE = '\w+'/, `const CACHE = '${name}'`);
  return d;
}
let root = process.env.OLD || copy('a');
const srv = http.createServer((q, r) => {
  const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html'));
  if (!fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, {
    'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream',
    'cache-control': 'max-age=600',
  });
  r.end(fs.readFileSync(f));
});
srv.listen(0, async () => {
  const b = await chromium.launch(),
    c = await b.newContext(),
    url = `http://localhost:${srv.address().port}/`,
    at = (p, v) =>
      p.waitForFunction((v) => window.VER === v && document.readyState === 'complete', v, { timeout: 15000 });
  try {
    let p = await c.newPage();
    await p.goto(url);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.close();
    root = copy('b');
    // Jedno otevření stačí: stará stránka se sama vymění a nic v ní není ze staré paměti.
    p = await c.newPage();
    await p.goto(url);
    await at(p, 'b');
    // Rozepsaný text se neztratí, nová verze počká na klepnutí.
    root = copy('c');
    await p.evaluate(() => {
      document.querySelectorAll('dialog[open]').forEach((d) => d.close());
      show('trenink');
    });
    // Okno přihlášení se otevírá se zpožděním a psaní by si vzalo, proto se text vloží přímo.
    await p.evaluate(() => {
      document.querySelector('#city').value = 'Rozepsáno';
      document.querySelector('#city').dispatchEvent(new Event('input', { bubbles: true }));
    });
    await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await p.waitForSelector('#newver:not([hidden])');
    assert.equal(await p.inputValue('#city'), 'Rozepsáno');
    assert.equal(await p.evaluate(() => VER), 'b');
    await p.evaluate(() => document.querySelector('#newver').click());
    await at(p, 'c');
    // Bez signálu se otevře poslední verze.
    srv.closeAllConnections();
    await c.setOffline(true);
    await p.reload();
    await at(p, 'c');
    console.log('Update OK');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  }
  await b.close();
  srv.close();
});
