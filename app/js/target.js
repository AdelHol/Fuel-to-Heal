function train(k) {
  const w = set?.w || 0,
    done = acts
      .filter((a) => a.date === k)
      .map((a) => {
        const est = (T[a.g][1] * w * a.min) / 60,
          low = ['strength', 'climb', 'yoga'].includes(a.g) || !a.kcal;
        return { ...a, use: low ? Math.max(a.kcal, est) : a.kcal, up: low && est > a.kcal };
      });
  const pl = plans
    .filter((p) => p.date === k)
    .map((p) => ({ ...p, use: (T[p.g][1] * w * p.min) / 60, hit: done.some((a) => a.g === p.g) }));
  return { done, pl, all: [...done, ...pl.filter((p) => !p.hit)] };
}
function target(k) {
  if (!set) return null;
  const t = train(k),
    ex = t.all.reduce((s, a) => s + a.use, 0),
    eff = t.all.reduce((s, a) => s + a.min * (['ride', 'run', 'ski', 'swim'].includes(a.g) ? 1 : 0.5), 0);
  const ffm = set.bf ? set.w * (1 - set.bf / 100) : 0,
    rmr = ffm ? 370 + 21.6 * ffm : 10 * set.w + 6.25 * set.h - 5 * set.a + (set.s === 'm' ? 5 : -161);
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
    base,
    ea: ffm ? base / ffm : 0,
  };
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
