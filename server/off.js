// Live product lookup by barcode in Open Food Facts.
const BASE = process.env.OFF_BASE || 'https://world.openfoodfacts.org',
  FIELDS = 'code,product_name,product_name_cs,brands,nutriments';
const n = (v, max) => (v === '' || v == null || !(Number(v) >= 0 && Number(v) <= max) ? null : Number(v));
const round = (v) => (v == null ? null : Math.round(v * 100) / 100);

// Records are written by volunteers, obviously wrong values are dropped.
function clean(p) {
  const x = p?.nutriments || {},
    kcal = n(x['energy-kcal_100g'], 900),
    c = n(x.carbohydrates_100g, 100),
    pr = n(x.proteins_100g, 100),
    f = n(x.fat_100g, 100),
    name = String(p?.product_name_cs || p?.product_name || '').trim();
  if (!name || [kcal, c, pr, f].includes(null) || c + pr + f > 105) return null;
  if (kcal && kcal === c && c === pr && pr === f) return null;
  if (Math.abs(4 * c + 4 * pr + 9 * f - kcal) > Math.max(30, kcal * 0.3)) return null;
  // Minerals and vitamins are in grams.
  const mg = (k, max) => (n(x[k + '_100g'], 1) == null ? null : n(x[k + '_100g'] * 1e3, max)),
    ug = (k, max) => (n(x[k + '_100g'], 1) == null ? null : n(x[k + '_100g'] * 1e6, max));
  const v = {
    ...{ kcal, c, p: pr, f, ca: mg('calcium', 3000), fe: mg('iron', 100), mg: mg('magnesium', 1000) },
    ...{ zn: mg('zinc', 100), d: ug('vitamin-d', 250), b12: ug('vitamin-b12', 1000) },
  };
  for (const k in v) v[k] = round(v[k]);
  return {
    name: [
      name,
      String(p.brands || '')
        .split(',')[0]
        .replace(/^[a-z]{2}:/, '')
        .trim(),
    ]
      .filter(Boolean)
      .join(', ')
      .slice(0, 120),
    ...v,
  };
}
// A browser can't send its own user agent, the request could be refused.
const headers = typeof window === 'undefined' ? { 'user-agent': 'FoodDiary/1.0' } : {};
// Search by name among all products worldwide, only on request because of the limit of 10 queries a minute.
const SEARCH = process.env.OFF_SEARCH || 'https://search.openfoodfacts.org';
async function find(q) {
  const u = `${SEARCH}/search?` + new URLSearchParams({ q, langs: 'cs,en', page_size: 40, fields: FIELDS });
  const r = await fetch(u, { headers, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error('off ' + r.status);
  const seen = new Set();
  return (
    ((await r.json()).hits || [])
      .map((p) => ({ ...clean(p), code: /^\d{8,14}$/.test(p.code) ? p.code : '' }))
      .filter((x) => x.name && !seen.has(x.name) && seen.add(x.name))
      // Codes starting with 859 are registered in Czechia, those come first.
      .sort((a, b) => b.code.startsWith('859') - a.code.startsWith('859'))
      .slice(0, 10)
  );
}
// Brand and name only. For supplements, nutrients in the database are often wrong or missing.
const label = async (code) => titled(await load(code));
function titled(p) {
  const name = String(p?.product_name_cs || p?.product_name || '').trim(),
    brand = String([].concat(p?.brands || '')[0])
      .split(',')[0]
      .replace(/^[a-z]{2}:/, '')
      .trim();
  if (!name) return brand ? { name: brand } : null;
  return { name: (fits(name, brand) ? name : brand + ' ' + name).slice(0, 120) };
}
const fits = (name, brand) => !brand || name.toLowerCase().includes(brand.toLowerCase());
const product = async (code) => clean(await load(code));
async function load(code) {
  const r = await fetch(`${BASE}/api/v2/product/${code}.json?fields=${FIELDS}`, {
    headers,
    signal: AbortSignal.timeout(10000),
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('off ' + r.status);
  return (await r.json()).product;
}
// Supplements by name: energy is mostly missing, so only brand, name and code.
async function labels(q) {
  const u = `${SEARCH}/search?` + new URLSearchParams({ q, langs: 'cs,en', page_size: 20, fields: FIELDS }),
    r = await fetch(u, { headers, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error('off ' + r.status);
  const seen = new Set();
  return ((await r.json()).hits || [])
    .map((p) => ({ name: titled(p)?.name, code: /^\d{8,14}$/.test(p.code) ? p.code : '' }))
    .filter((x) => x.name && !seen.has(x.name) && seen.add(x.name))
    .slice(0, 8);
}
module.exports = { product, label, labels, find };
