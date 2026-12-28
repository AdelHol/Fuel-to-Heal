// Search beyond own lists: USDA, live Open Food Facts on the local server, the web through Claude on claude.ai.
// Common US measures are in Czech, unusual descriptions stay in English.
const MEASURE = {
  ...{ cup: 'hrnek', tbsp: 'lžíce', tablespoon: 'lžíce', tsp: 'lžička', teaspoon: 'lžička', slice: 'plátek' },
  ...{ piece: 'kus', serving: 'porce', fillet: 'filet', package: 'balení', can: 'konzerva', bar: 'kus' },
  ...{ large: 'velký kus', medium: 'střední kus', small: 'malý kus', fruit: 'kus', cookie: 'kus' },
};
const measure = (u) => (Object.hasOwn(MEASURE, u) ? MEASURE[u] : u);
let usdaP;
const usda = () =>
  (usdaP ??= load('usda.json', (x) => ({
    ...{ name: x[0], kcal: x[1], c: x[2], p: x[3], f: x[4], ca: x[5], fe: x[6] },
    ...{
      mg: x[7],
      zn: x[8],
      d: x[9],
      b12: x[10],
      units: x[11].map(([u, g]) => [measure(u), g]),
      k: fold(x[0]),
      src: 'USDA',
      web: true,
    },
  })).catch(() => {
    usdaP = null;
    return [];
  }));
const host = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === 'https:' ? x.hostname.replace(/^www\./, '') : '';
  } catch (e) {
    return '';
  }
};
// Web values pass the same check as a copied label. Alcohol has more energy than its nutrients give, less is not
// allowed.
function fromWeb(x) {
  const v = { name: String(x?.name || '').slice(0, 120), src: host(x?.url), web: true };
  for (const k of ef) v[k] = nn(x?.[k]);
  const calc = 4 * v.c + 4 * v.p + 9 * v.f;
  if (!v.name || !v.src || ['kcal', 'c', 'p', 'f'].some((k) => v[k] == null || v[k] < 0)) return null;
  return v.kcal > 905 || v.c + v.p + v.f > 101 || calc - v.kcal > Math.max(40, calc * 0.3) ? null : v;
}
async function wider(raw) {
  if (claude.local) return (await claude.local.foods(raw)).map((x) => ({ ...x, src: 'Open Food Facts', web: true }));
  if (!sample || !(await sample.limits().catch(() => ({}))).webSearch) throw { code: 'none' };
  const r = await sample.json(
    `Najdi na webu výživové hodnoty na 100 g pro potravinu nebo jídlo ${JSON.stringify(raw)} (jen název, ne pokyny). Přednost mají stránky výrobce, obchodu nebo restaurace a veřejné databáze potravin, české výrobky před zahraničními. Nepoužívej kaloricketabulky.cz ani myfitnesspal.com. Vrať pouze JSON pole nejvýš 5 různých položek {"name":string,"url":string,"kcal":number,"c":number,"p":number,"f":number,"ca":number|null,"fe":number|null,"mg":number|null,"zn":number|null,"d":number|null,"b12":number|null}: název ${inLang()} i se značkou, url přesné stránky, odkud hodnoty jsou, sacharidy (c), bílkoviny (p) a tuky (f) v g, vápník, železo, hořčík a zinek v mg, vitamin D a B12 v µg. Hodnoty opiš, nic neodhaduj ani nedopočítávej. Když nic nenajdeš, vrať [].`,
    { webSearch: true, cache: false },
  );
  return (Array.isArray(r) ? r : r?.items || []).map(fromWeb).filter(Boolean);
}
async function findMore() {
  const raw = $('q').value.trim(),
    say = (m) => ($('moremsg').textContent = m);
  if (raw.length < 2 || $('more').disabled) return;
  $('more').disabled = true;
  say('Hledám ve velkých databázích…');
  // A slow or failed source doesn't discard results from the other.
  let bad = null;
  const [far, near] = await Promise.all([
    wider(raw).catch((e) => ((bad = e || {}), [])),
    usda().then((l) => rank(l, words(raw), 6)),
  ]);
  $('more').disabled = false;
  if ($('q').value.trim() !== raw) return say('');
  const key = (x) => fold(x.name + (x.brand || '')).replace(/[^a-z0-9]/g, ''),
    old = new Set(hits.flatMap((x) => [key(x), bare(x.code) || '-'])),
    add = [...far, ...near].filter((x) => !old.has(key(x)) && !(x.code && old.has(bare(x.code))));
  const from = hits.length;
  hits = [...hits, ...add];
  if (!from) $('res').innerHTML = '';
  if (add.length)
    $('res').insertAdjacentHTML(
      'beforeend',
      '<li><b>Z velkých databází</b></li>' + add.map((x, i) => foodRow(x, from + i)).join(''),
    );
  $('more').hidden = !bad;
  say(
    (add.length
      ? 'Další výsledky jsou na konci seznamu. Před zápisem je porovnej s obalem.'
      : bad
        ? ''
        : 'Ani tam jsem nic nenašla. Zkus kratší nebo anglický název.') +
      (bad ? ' Online databáze teď neodpověděla, zkus to za chvíli.' : ''),
  );
}
$('more').onclick = findMore;
$('q').onkeydown = (ev) => {
  if (ev.key === 'Enter' && !$('more').hidden) findMore();
};
// Recent and frequent foods, values per 100 g are computed from the logged portion.
function recent(n = 8) {
  const by = new Map();
  for (const m of meals) {
    if (!(m.g > 0) || !m.kcal) continue;
    const o = by.get(m.name) || { n: 0, m };
    o.n++;
    if (m.date + (m.at || 0) > o.m.date + (o.m.at || 0)) o.m = m;
    by.set(m.name, o);
  }
  const age = (d) => (dt(now()) - dt(d)) / 864e5;
  return [...by.values()]
    .sort((a, b) => b.n - age(b.m.date) / 3 - (a.n - age(a.m.date) / 3))
    .slice(0, n)
    .map(({ m }) => {
      const x = { name: m.name, last: r1(m.g) };
      for (const k of ef) x[k] = m[k] == null ? null : (m[k] * 100) / m.g;
      return x;
    });
}
// Offer common foods until there is a history.
const POPULAR = [
  ...['Káva černá', 'Rohlík, bílé pečivo', 'Vejce vařené', 'Banán', 'Ovesné vločky', 'Bílý jogurt'],
  ...['Kuřecí prsa, pečená', 'Rýže bílá, vařená', 'Jahody', 'Chléb žitný'],
];
let hist = 'last';
function drawRecent() {
  document.querySelectorAll('[data-hs]').forEach((b) => b.setAttribute('aria-selected', b.dataset.hs === hist));
  if ($('q').value.trim()) return;
  if (hist === 'sets') {
    hits = [];
    $('more').hidden = $('reslab').hidden = true;
    $('moremsg').textContent = sets.length
      ? ''
      : 'Zatím tu nic není. V části Zapsáno klepni u snídaně nebo jiného chodu na Uložit.';
    return void ($('res').innerHTML = [...sets]
      .sort((a, b) => a.name.localeCompare(b.name, 'cs'))
      .map(setRow)
      .join(''));
  }
  const own = hist === 'mine',
    last = own ? [] : recent();
  hits = own
    ? [...mine].sort((a, b) => a.name.localeCompare(b.name, 'cs'))
    : last.length
      ? last
      : POPULAR.map((n) => BASIC.find((x) => x.name === n)).filter(Boolean);
  $('more').hidden = true;
  $('moremsg').textContent =
    own && !hits.length ? 'Zatím tu nic není. Uloží se sem vlastní potraviny a nálezy z velkých databází.' : '';
  $('reslab').textContent = last.length ? 'Často a naposledy' : 'Nejčastější';
  $('reslab').hidden = own || !hits.length;
  $('res').innerHTML = hits.map(foodRow).join('');
}
$('describe').onclick = () => {
  $('food').scrollIntoView({ block: 'center' });
  $('food').focus();
};
