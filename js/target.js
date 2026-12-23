// Kolik z aktivity se počítá, volí se v Moje údaje. Údaje uložené před touhle volbou ji nemají a platí pro ně 80 %,
// nový účet začíná s celou aktivitou.
const actShare = () => (set?.ak === 1 ? 1 : 0.8);
function train(k) {
  const w = set?.w || 0,
    share = actShare(),
    done = acts
      .filter((a) => a.date === k)
      .map((a) => {
        const est = (T[a.g][1] * w * a.min) / 60,
          low = ['strength', 'climb', 'yoga'].includes(a.g) || !a.kcal;
        const whole = low ? Math.max(a.kcal, est) : a.kcal;
        return { ...a, whole, use: whole * share, up: low && est > a.kcal };
      });
  const pl = plans
    .filter((p) => p.date === k)
    .map((p) => ({
      ...p,
      whole: (T[p.g][1] * w * p.min) / 60,
      use: ((T[p.g][1] * w * p.min) / 60) * share,
      hit: done.some((a) => a.g === p.g),
    }));
  return { done, pl, all: [...done, ...pl.filter((p) => !p.hit && k >= now())] };
}
// Energie z alkoholu: u alkoholických nápojů to, co nevysvětlí sacharidy, bílkoviny a tuky.
const DRINK =
  /\b(piv[oa]|vin[oa]|sekt|prosecco|sampansk|cava|vodk|rum|tuzemak|whisk|bourbon|gin|liker|becherovk|fernet|slivovic|palenk|hruskovic|merunkovic|destilat|tvrdy alkohol|medovin|svarak|svaren|punc|grog|aperol|spritz|cider|mojito|koktejl|drink|martini|tequil|konak|brandy|radler|jagermeister|burcak|absint|vermut|cinzano|portsk|beers?\b|wine\b|spirits?\b|champagne|liqueur|schnapps|bourbon|port wine|mead\b)/;
function alcoholOf(m) {
  const n = fold(String(m.name || ''));
  if (!DRINK.test(n) || /nealko|alcohol.?free|bezalko|bez alko|non.?alco/.test(n)) return 0;
  const rest = num(m.kcal) - 4 * num(m.c) - 4 * num(m.p) - 9 * num(m.f);
  return rest > Math.max(5, num(m.kcal) * 0.15) ? rest : 0;
}
const alcohol = (k) => meals.filter((m) => m.date === k).reduce((s, m) => s + alcoholOf(m), 0);
// Energie z alkoholických nápojů i s jejich cukrem, a jestli je to víc než třetina všeho přijatého.
const drinks = (k) => meals.filter((m) => m.date === k && alcoholOf(m) > 0).reduce((s, m) => s + num(m.kcal), 0);
const tooMuch = (drink, all) => drink > 0 && drink > all / 3 + 0.01;
// Den jen z alkoholu: alkoholické nápoje a k nim nejvýš 50 kcal z čehokoli jiného.
const onlyAlcohol = (k) => {
  const ms = meals.filter((m) => m.date === k),
    rest = ms.filter((m) => !alcoholOf(m)).reduce((s, m) => s + num(m.kcal), 0);
  return alcohol(k) > 0 && rest < 50;
};
// Intenzita z průměrného tepu: podíl tepové rezervy, do 40 % lehká, do 60 % střední.
function intensity(a) {
  if (!a.hr) return '';
  const rs = Object.values(well)
      .map((w) => w.rhr)
      .filter(Boolean),
    rest = rs.length ? rs.reduce((x, y) => x + y) / rs.length : 60,
    top = Math.max(set?.a ? 208 - 0.7 * set.a : 185, ...acts.map((x) => x.max || 0)),
    r = (a.hr - rest) / (top - rest);
  return r < 0.4 ? 'lehká' : r < 0.6 ? 'střední' : 'vysoká';
}
// Bilance dne: přijaté kalorie proti celému výdeji, stejnému jako na záložce Dnes.
function balance(k) {
  const t = target(k),
    done = train(k).done,
    logged = meals.some((m) => m.date === k),
    inn = eaten(k).kcal,
    w = well[k] || {};
  return {
    logged,
    inn,
    done,
    total: t?.kcal || 0,
    bal: t && logged ? inn - t.kcal : null,
    act: w.active || done.reduce((s, a) => s + a.use, 0),
    actFrom: w.active ? 'Garmin' : 'z tréninků',
    garmin: w.total || 0,
  };
}
function target(k) {
  if (!set) return null;
  const t = train(k),
    ex = t.all.reduce((s, a) => s + a.use, 0),
    exAll = t.all.reduce((s, a) => s + a.whole, 0),
    eff = t.all.reduce((s, a) => s + a.min * (['ride', 'run', 'ski', 'swim'].includes(a.g) ? 1 : 0.5), 0);
  const ffm = set.bf ? set.w * (1 - set.bf / 100) : 0,
    calc = ffm ? 370 + 21.6 * ffm : 10 * set.w + 6.25 * set.h - 5 * set.a + (set.s === 'm' ? 5 : -161),
    // Bazální výdej z InBody má přednost. Hodnota daleko od výpočtu je nejspíš překlep nebo chyba čtení.
    ib = set.r >= calc * 0.85 && set.r <= calc * 1.25,
    rmr = ib ? set.r : calc;
  const base = set.b || rmr * set.n,
    kcal = base + ex,
    p = 1.8 * set.w;
  const c = Math.min(
    (kcal - 4 * p - 9 * set.w) / 4,
    (eff < 20 ? 4 : eff < 60 ? 5 : eff < 120 ? 6.5 : eff < 180 ? 8 : 10) * set.w,
  );
  const f = Math.min((kcal - 4 * c - 4 * p) / 9, Math.max(set.w, (0.35 * kcal) / 9));
  return {
    kcal,
    c: (kcal - 4 * p - 9 * f) / 4,
    p,
    f,
    ca: 1500,
    ...(set.s === 'm' ? { fe: 11, mg: 350, zn: 12 } : { fe: 18, mg: 300, zn: 10 }),
    d: 15,
    b12: 4,
    ex,
    exAll,
    base,
    rmr,
    ib,
    ea: ffm ? (kcal - exAll) / ffm : 0,
  };
}
// Průměrný celý výdej za 14 dní před dnem k. Bez načtených tréninků by vyšel nízko, proto pak 0.
function meanNeed(k) {
  const days = [...Array(14)].map((_, i) => shift(k, -1 - i));
  if (!set || !acts.some((a) => a.date <= days[13]) || !acts.some((a) => days.includes(a.date))) return 0;
  return days.reduce((s, d) => s + target(d).kcal, 0) / 14;
}
const eaten = (k) =>
  meals
    .filter((m) => m.date === k)
    .reduce(
      (s, m) => {
        for (const x in s) s[x] += num(m[x]);
        return s;
      },
      Object.fromEntries(ef.map((k) => [k, 0])),
    );
