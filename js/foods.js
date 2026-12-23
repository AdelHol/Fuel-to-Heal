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
  k2: fold(EN_FOOD[x[0]] || ''),
}))
  .then((a) => {
    BASIC = a;
    recipes();
    dishes();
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
    pack: x[10],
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
// Běžná česká jídla z domácích receptů, hodnoty se počítají ze surovin v basic.json. Číslo za názvem je porce v g,
// další je hotová hmotnost (voda se vyvaří nebo přidá), pak suroviny v g.
const DISH = [
  ['Míchaná vejce', 150, 160, 'Vejce', 165, 'Máslo', 10],
  ['Vaječná omeleta se sýrem', 180, 185, 'Vejce', 165, 'Sýr eidam', 30, 'Máslo', 8],
  ['Chléb s máslem', 70, 70, 'Chléb žitný', 60, 'Máslo', 10],
  ['Ovesná kaše s mlékem', 300, 300, 'Ovesné vločky', 60, 'Mléko polotučné', 250],
  [
    'Guláš hovězí',
    300,
    1000,
    'Hovězí zadní, dušené',
    380,
    'Cibule',
    250,
    'Řepkový olej',
    40,
    'Pšeničná mouka hladká',
    30,
  ],
  [
    'Svíčková omáčka',
    200,
    1000,
    'Mrkev',
    250,
    'Cibule',
    100,
    'Smetana ke šlehání',
    200,
    'Pšeničná mouka hladká',
    40,
    'Máslo',
    40,
    'Cukr',
    20,
  ],
  [
    'Houskový knedlík',
    150,
    1000,
    'Pšeničná mouka hladká',
    500,
    'Rohlík, bílé pečivo',
    100,
    'Mléko polotučné',
    250,
    'Vejce',
    55,
  ],
  ['Bramborový knedlík', 150, 1000, 'Brambory vařené', 750, 'Pšeničná mouka hladká', 230, 'Vejce', 55],
  [
    'Řízek kuřecí, smažený',
    150,
    150,
    'Kuřecí prsa, pečená',
    95,
    'Pšeničná mouka hladká',
    10,
    'Rohlík, bílé pečivo',
    20,
    'Vejce',
    15,
    'Řepkový olej',
    14,
  ],
  [
    'Řízek vepřový, smažený',
    150,
    150,
    'Vepřová pečeně',
    95,
    'Pšeničná mouka hladká',
    10,
    'Rohlík, bílé pečivo',
    20,
    'Vejce',
    15,
    'Řepkový olej',
    14,
  ],
  [
    'Smažený sýr',
    150,
    150,
    'Sýr eidam',
    100,
    'Pšeničná mouka hladká',
    10,
    'Rohlík, bílé pečivo',
    20,
    'Vejce',
    15,
    'Řepkový olej',
    12,
  ],
  [
    'Smažený kapr',
    200,
    200,
    'Pstruh, pečený',
    140,
    'Pšeničná mouka hladká',
    12,
    'Rohlík, bílé pečivo',
    25,
    'Vejce',
    18,
    'Řepkový olej',
    18,
  ],
  [
    'Bramborový salát s majonézou',
    250,
    1000,
    'Brambory vařené',
    620,
    'Majonéza',
    120,
    'Vejce vařené',
    110,
    'Mrkev',
    60,
    'Hrášek',
    50,
    'Okurka',
    50,
  ],
  ['Bramboráky', 150, 1000, 'Brambory vařené', 750, 'Pšeničná mouka hladká', 120, 'Vejce', 80, 'Řepkový olej', 90],
  [
    'Bramboračka',
    300,
    1000,
    'Brambory vařené',
    250,
    'Mrkev',
    80,
    'Žampiony',
    40,
    'Pšeničná mouka hladká',
    20,
    'Máslo',
    20,
  ],
  ['Čočková polévka', 300, 1000, 'Čočka vařená', 300, 'Mrkev', 80, 'Cibule', 50, 'Řepkový olej', 15],
  [
    'Vývar s nudlemi a masem',
    300,
    1000,
    'Hovězí vývar',
    750,
    'Těstoviny, vařené',
    130,
    'Hovězí zadní, dušené',
    60,
    'Mrkev',
    60,
  ],
  [
    'Sekaná',
    150,
    1000,
    'Mleté hovězí, propečené',
    400,
    'Vepřová pečeně',
    350,
    'Rohlík, bílé pečivo',
    130,
    'Vejce',
    110,
  ],
  [
    'Vánočka',
    80,
    1000,
    'Pšeničná mouka hladká',
    590,
    'Máslo',
    130,
    'Cukr',
    100,
    'Mléko polotučné',
    210,
    'Vejce',
    70,
    'Rozinky',
    60,
    'Mandle',
    30,
  ],
  [
    'Linecké cukroví s džemem',
    40,
    1000,
    'Pšeničná mouka hladká',
    470,
    'Máslo',
    310,
    'Cukr',
    150,
    'Džem',
    120,
    'Vejce',
    40,
  ],
  ['Vanilkové rohlíčky', 40, 1000, 'Pšeničná mouka hladká', 420, 'Máslo', 320, 'Cukr', 160, 'Vlašské ořechy', 160],
  ['Cappuccino', 200, 200, 'Káva černá', 50, 'Mléko polotučné', 150],
  ['Caffè latte', 300, 300, 'Káva černá', 60, 'Mléko polotučné', 240],
  ['Iontový nápoj, domácí', 500, 1000, 'Cukr', 60],
  ['Svařák', 200, 1000, 'Víno červené', 950, 'Cukr', 70],
];
let DISHES = [];
const dishes = () =>
  (DISHES = DISH.map(([name, s, total, ...a]) => {
    const o = { name, brand: 'domácí recept, orientačně', s, k: fold(name), k2: fold(EN_FOOD[name] || '') };
    ef.forEach((k) => (o[k] = 0));
    for (let i = 0; i < a.length; i += 2) {
      const b = BASIC.find((x) => x.name === a[i]);
      if (!b) return null;
      ef.forEach((k) => (o[k] = o[k] == null || b[k] == null ? null : o[k] + (b[k] * a[i + 1]) / total));
    }
    return o;
  }).filter(Boolean));

// Hledání snese jiný tvar slova: spojky přeskočí, běžná synonyma převede a koncovku zkrátí.
const SYN = {
  vajicka: 'vejce',
  vajicko: 'vejce',
  vajec: 'vejce',
  chleba: 'chleb',
  kure: 'kurec',
  kureci: 'kurec',
  kuretem: 'kurec',
  rohliky: 'rohlik',
  slivovice: 'destilat',
  rum: 'destilat',
  vodka: 'destilat',
  gin: 'destilat',
  whisky: 'destilat',
  ionak: 'iontovy',
};
const words = (t) => {
  const all = fold(t)
      .split(/[^a-z0-9%]+/)
      .filter(Boolean),
    w = all.filter(
      (x, i) => !(i === 0 && /^\d+$/.test(x)) && !['s', 'se', 'v', 've', 'na', 'z', 'ze', 'a', 'i', 'do'].includes(x),
    );
  return w.length ? w : all;
};
const stem = (w) => {
  const x = Object.hasOwn(SYN, w) ? SYN[w] : w;
  return x.length > 3 ? x.replace(/(ami|emi|ovou|ovy|ova|ove|eho|ych|em|ou|um|mi|[aeiouy])$/, '') : x;
};
const alike = (x, ws) => {
  const k = ' ' + x.k.replace(/[^a-z0-9%]+/g, ' ');
  return ws.every((w) => k.includes(' ' + stem(w)));
};
// Nejdřív přesná shoda, pak stejné slovo v jiném tvaru.
const points = (k, ws) => {
  const exact = ws.every((w) => k.includes(w));
  if (!exact && !alike({ k }, ws)) return null;
  const at = exact ? ws[0] : stem(ws[0]),
    rest = k.slice(at.length),
    place = k.startsWith(at) ? (exact && !/^[a-z]/.test(rest) ? -8 : 0) : k.includes(' ' + at) ? 20 : 60;
  return place + k.length / 4 + (exact ? 0 : 12);
};
// Základní potraviny a jídla jde hledat česky i anglicky, bere se lepší shoda.
const rate = (list, ws, bonus) =>
  list.flatMap((x) => {
    const all = [points(x.k, ws), points(x.k2 || '', ws)].filter((v) => v != null);
    return all.length ? [[Math.min(...all) + bonus, x]] : [];
  });
const best = (rated, n) =>
  rated
    .sort((a, b) => a[0] - b[0])
    .slice(0, n)
    .map((x) => x[1]);
const rank = (list, ws, n) => (ws.length ? best(rate(list, ws, 0), n) : []);
// Vlastní potraviny a základní seznam mají přednost před obchodem.
const search = (raw, n = 8) => {
  const ws = words(raw);
  if (!ws.length) return [];
  const hit = best(
    [...rate(mine, ws, -60), ...rate(BASIC, ws, -40), ...rate(DISHES, ws, -40), ...rate(SHOP || [], ws, 0)],
    n,
  );
  // Složené jídlo, které v seznamu není: nabídne jeho části zvlášť.
  return hit.length || ws.length < 2 ? hit : [...new Set(ws.flatMap((w) => search(w, 3)))].slice(0, n);
};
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
