// Update to a new version: the server lets browsers cache files for 10 minutes like GitHub Pages. OLD=folder starts
// from another build, otherwise two copies of dist/ are used.
const { chromium } = require('playwright'),
  assert = require('assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  http = require('http'),
  dist = path.join(__dirname, '../dist'),
  TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' };
// Copy of the build with another title and version number.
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
    // One opening is enough: the old page replaces itself and nothing comes from the old cache.
    p = await c.newPage();
    await p.goto(url);
    await at(p, 'b');
    // Text being typed isn't lost, the new version waits for a tap.
    root = copy('c');
    await p.evaluate(() => {
      document.querySelectorAll('dialog[open]').forEach((d) => d.close());
      show('trenink');
    });
    // The sign-in dialog opens with a delay and would take the typing, so insert the text directly.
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
    // Offline, the last version opens.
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
