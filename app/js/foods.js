const load = (u, f) =>
  fetch(u)
    .then((r) => {
      if (!r.ok) throw 0;
      return r.json();
    })
    .then((a) => a.map(f));
let BASIC = [],
  SHOP = null,
  mine = [],
  hits = [],
  pick = null,
  shopP;
const bare = (c) =>
    String(c || '')
      .replace(/\D/g, '')
      .replace(/^0+/, ''),
  fold = (t) =>
    t
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
const okEan = (c) => {
  if (!/^(\d{8}|\d{12,13})$/.test(c)) return false;
  const d = [...c].map(Number).reverse();
  return d.reduce((a, x, i) => a + x * (i % 2 ? 3 : 1), 0) % 10 === 0;
};
const basicP = load('basic.json', (x) => ({
  name: x[0],
  kcal: x[1],
  c: x[2],
  p: x[3],
  f: x[4],
  ca: x[5],
  fe: x[6],
  s: x[7],
  mg: x[8],
  zn: x[9],
  d: x[10],
  b12: x[11],
  k: fold(x[0]),
}))
  .then((a) => {
    BASIC = a;
    recipes();
  })
  .catch(() => {});
const shop = () =>
  (shopP ??= load('foods.json', (x) => ({
    code: x[0],
    name: x[1],
    brand: x[2],
    kcal: x[3],
    c: x[4],
    p: x[5],
    f: x[6],
    ca: x[7],
    fe: x[8],
    s: x[9],
    k: fold(x[1] + ' ' + x[2]),
  }))
    .then((a) => (SHOP = a))
    .catch(() => {
      shopP = null;
      return (SHOP = []);
    }));
const byCode = (c) => {
  const b = bare(c);
  return [...mine, ...(SHOP || [])].find((x) => x.code && bare(x.code) === b);
};
const scale = (x, g) => {
  const o = { name: x.name, g };
  for (const k of ef) o[k] = x[k] == null ? null : (x[k] * g) / 100;
  return o;
};
const conv = (a) =>
  a
    .map((x) => {
      const g = num(x.g),
        b = x.id != null && BASIC[x.id];
      if (!g || (!b && !isFinite(parseFloat(x.kcal)))) return null;
      const v = b
        ? { ...b }
        : {
            kcal: num(x.kcal),
            c: num(x.c),
            p: num(x.p),
            f: num(x.f),
            ...Object.fromEntries(MK.map((k) => [k, nn(x[k])])),
          };
      v.name = String(x.name || b?.name);
      return scale(v, Math.min(3000, g));
    })
    .filter(Boolean);
const REC = [
  ['Dva rohlíky s máslem a medem', 'Rohlík, bílé pečivo', 86, 'Máslo', 15, 'Med', 30],
  [
    'Ovesná kaše s mlékem, banánem a ořechy',
    'Ovesné vločky',
    70,
    'Mléko polotučné',
    250,
    'Banán',
    120,
    'Vlašské ořechy',
    20,
  ],
  ['Rýže s kuřetem a olivovým olejem', 'Rýže bílá, vařená', 300, 'Kuřecí prsa, pečená', 130, 'Olivový olej', 12],
  [
    'Těstoviny s hovězím masem a parmazánem',
    'Těstoviny, vařené',
    300,
    'Mleté hovězí, propečené',
    100,
    'Rajčatová omáčka',
    100,
    'Parmazán',
    15,
  ],
  ['Řecký jogurt s granolou a medem', 'Řecký jogurt plnotučný', 200, 'Granola', 60, 'Med', 15],
  ['Banán a hrst mandlí', 'Banán', 130, 'Mandle', 30],
  [
    'Losos s bramborem a špenátem',
    'Losos, pečený',
    150,
    'Brambory vařené',
    300,
    'Špenát dušený',
    100,
    'Olivový olej',
    10,
  ],
  ['Chléb s eidamem a vejcem', 'Chléb žitný', 120, 'Sýr eidam', 40, 'Vejce vařené', 55],
  ['Velké kakao z plnotučného mléka', 'Mléko plnotučné', 400, 'Kakao prášek', 10, 'Cukr', 15],
  ['Čočka s vejcem a chlebem', 'Čočka vařená', 300, 'Vejce', 110, 'Chléb žitný', 60, 'Olivový olej', 10],
  ['Sardinky s chlebem a rajčetem', 'Sardinky v oleji', 90, 'Chléb žitný', 120, 'Rajče', 100],
];
let F = [];
const recipes = () =>
  (F = REC.map(([name, ...a]) => {
    const o = { name, g: 0 };
    ef.forEach((k) => (o[k] = 0));
    for (let i = 0; i < a.length; i += 2) {
      const b = BASIC.find((x) => x.name === a[i]);
      if (!b) return null;
      o.g += a[i + 1];
      ef.forEach((k) => (o[k] += (num(b[k]) * a[i + 1]) / 100));
    }
    return o;
  }).filter(Boolean));
