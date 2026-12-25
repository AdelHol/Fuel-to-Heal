// Vlastní server aplikace: běží jen na tomto počítači, ukládá data i klíč ke Garminu do složky data/.
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  garmin = require('./garmin'),
  ocr = require('./ocr'),
  claude = require('./claude'),
  weather = require('./weather'),
  off = require('./off');

const PORT = Number(process.env.PORT) || 4321,
  APP = path.join(__dirname, '../app'),
  DATA = process.env.DATA_DIR || path.join(__dirname, '../data'),
  DB = path.join(DATA, 'db.json'),
  KEYS = path.join(DATA, 'keys.json'),
  LISTS = 'data/users/local/lists/',
  TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' };

fs.mkdirSync(DATA, { recursive: true, mode: 0o700 });
const read = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {});
// Zápis přes dočasný soubor, aby výpadek uprostřed nepoškodil uložená data.
const write = (f, v) => {
  fs.writeFileSync(f + '.tmp', JSON.stringify(v), { mode: 0o600 });
  fs.renameSync(f + '.tmp', f);
};
let db = read(DB),
  keys = read(KEYS),
  token = null,
  syncing = null;

const okPath = (p) => typeof p === 'string' && p.startsWith(LISTS) && /^[\w/-]{1,300}$/.test(p.slice(LISTS.length));
const daysApart = (a, b) => Math.abs(new Date(a) - new Date(b)) / 864e5;

async function sync() {
  if (!keys.garmin) throw new garmin.GarminError('key_missing');
  if (!token || Date.now() - token.at > 20 * 36e5)
    token = { value: await garmin.getToken(keys.garmin), at: Date.now() };
  const r = await garmin.sync(token.value).catch((e) => {
    token = null;
    throw e;
  });
  // Cyklus z Garminu doplní jen začátky, které ještě nejsou zapsané.
  const known = Object.keys(db)
    .filter((p) => p.startsWith(LISTS + 'cycle/'))
    .map((p) => db[p].date);
  for (const c of r.cycle) if (!known.some((d) => daysApart(d, c.date) < 4)) db[LISTS + 'cycle/' + c.date] = c;
  write(DB, db);
  return r;
}

const body = (q, max = 2e6) =>
  new Promise((ok, no) => {
    let s = '';
    q.setEncoding('utf8').on('data', (d) => {
      s += d;
      if (s.length > max) no(Object.assign(new Error('too large'), { status: 413 }));
    });
    q.on('end', () => {
      try {
        ok(s ? JSON.parse(s) : {});
      } catch (e) {
        no(Object.assign(e, { status: 400 }));
      }
    });
    q.on('error', no);
  });

async function api(q, url) {
  const route = `${q.method} ${url.pathname}`;
  if (route === 'GET /api/docs') return Object.fromEntries(Object.entries(db).filter(([p]) => p.startsWith(LISTS)));
  if (route === 'PUT /api/doc' || route === 'DELETE /api/doc') {
    const p = url.searchParams.get('path');
    if (!okPath(p)) throw Object.assign(new Error('path'), { status: 400 });
    if (q.method === 'PUT') db[p] = await body(q);
    else delete db[p];
    write(DB, db);
    return {};
  }
  if (route === 'GET /api/garmin') return { saved: !!keys.garmin };
  if (route === 'PUT /api/garmin') {
    const key = String((await body(q)).key || '').trim();
    if (!/^[\x21-\x7e]{20,1000}$/.test(key)) throw new garmin.GarminError('key_invalid');
    token = { value: await garmin.getToken(key), at: Date.now() };
    keys.garmin = key;
    write(KEYS, keys);
    return { saved: true };
  }
  if (route === 'DELETE /api/garmin') {
    delete keys.garmin;
    token = null;
    write(KEYS, keys);
    return { saved: false };
  }
  if (route === 'POST /api/garmin/sync') return (syncing ??= sync().finally(() => (syncing = null)));
  if (route === 'GET /api/claude') return { ok: !!claude.find() };
  if (route === 'POST /api/claude') {
    const { text, images = [] } = await body(q, 4e7);
    if (typeof text !== 'string' || !text || !Array.isArray(images) || images.length > 6)
      throw Object.assign(new Error('input'), { status: 400 });
    return { text: await claude.ask(text, images.map(String)) };
  }
  if (route === 'GET /api/foods' || route === 'GET /api/labels') {
    const text = (url.searchParams.get('q') || '').trim();
    if (text.length < 2 || text.length > 100) throw Object.assign(new Error('q'), { status: 400 });
    return { foods: await (route.endsWith('labels') ? off.labels : off.find)(text) };
  }
  if (route === 'GET /api/food' || route === 'GET /api/label') {
    const code = url.searchParams.get('code') || '';
    if (!/^\d{8,13}$/.test(code)) throw Object.assign(new Error('code'), { status: 400 });
    return { food: await (route.endsWith('label') ? off.label : off.product)(code) };
  }
  if (route === 'GET /api/weather') {
    const place = (url.searchParams.get('place') || '').trim().slice(0, 60);
    return { day: place ? await weather.forecast(place, url.searchParams.get('date')) : null };
  }
  throw Object.assign(new Error('not found'), { status: 404 });
}

function page(url, r) {
  const reader = url.pathname.startsWith('/vendor/ocr/') && ocr[url.pathname.slice(12)];
  const f =
    reader || path.normalize(path.join(APP, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
  if ((!reader && !f.startsWith(APP + path.sep)) || !fs.existsSync(f) || !fs.statSync(f).isFile())
    return r.writeHead(404).end();
  let b = fs.readFileSync(f);
  // Náhrada služeb, které jinak dává claude.ai. Musí se načíst před ostatními skripty.
  if (f.endsWith('index.html'))
    b = b
      .toString()
      .replace('<script src="js/core.js">', '<script src="js/local.js"></script>\n<script src="js/core.js">');
  r.writeHead(200, { 'content-type': (TYPES[f.split('.').pop()] || 'application/octet-stream') + '; charset=utf-8' });
  r.end(b);
}

const server = http.createServer(async (q, r) => {
  const port = server.address().port,
    hosts = [`localhost:${port}`, `127.0.0.1:${port}`];
  // Cizí stránka otevřená ve stejném prohlížeči nesmí číst data ani posílat příkazy.
  if (!hosts.includes(q.headers.host)) return r.writeHead(403).end();
  try {
    const url = new URL(q.url, 'http://' + q.headers.host);
    if (!url.pathname.startsWith('/api/')) return page(url, r);
    if (q.headers['x-app'] !== '1') return r.writeHead(403).end();
    const v = await api(q, url);
    r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(v));
  } catch (e) {
    const code = e instanceof garmin.GarminError || e instanceof claude.ClaudeError ? e.code : 'error';
    if (code === 'error' && !e.status) console.error(e);
    else if (code !== 'error') console.error(`${q.method} ${q.url.split('?')[0]}: ${code}`);
    if (!r.headersSent) r.writeHead(e.status || 502, { 'content-type': 'application/json' });
    r.end(JSON.stringify({ code }));
  }
});
server.listen(PORT, '127.0.0.1', () => console.log(`Aplikace běží na http://localhost:${server.address().port}`));
