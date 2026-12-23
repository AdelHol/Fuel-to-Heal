// Živé dohledání výrobku podle čárového kódu v Open Food Facts.
const BASE = process.env.OFF_BASE || 'https://world.openfoodfacts.org',
  FIELDS = 'code,product_name,product_name_cs,brands,nutriments';
const n = (v, max) => (v === '' || v == null || !(Number(v) >= 0 && Number(v) <= max) ? null : Number(v));
const round = (v) => (v == null ? null : Math.round(v * 100) / 100);

// Záznamy píšou dobrovolníci, zjevně chybné hodnoty se zahodí.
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
  // Minerály a vitaminy jsou v gramech.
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
        .trim(),
    ]
      .filter(Boolean)
      .join(', ')
      .slice(0, 120),
    ...v,
  };
}
async function product(code) {
  const r = await fetch(`${BASE}/api/v2/product/${code}.json?fields=${FIELDS}`, {
    headers: { 'user-agent': 'FoodDiary/1.0' },
    signal: AbortSignal.timeout(10000),
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('off ' + r.status);
  return clean((await r.json()).product);
}
module.exports = { product };
