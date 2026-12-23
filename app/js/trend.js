// Vývoj: 14 dní po dnech, 3 měsíce po týdnech, rok po měsících. Delší období jsou průměry zapsaných dní.
let span = 14;
const covered = (k) => {
  const a = target(k),
    b = eaten(k).kcal;
  return { k, b, r: a && b ? b / a.kcal : 0 };
};
const summary = (l) =>
  l.length
    ? `Z ${l.length} ${l.length === 1 ? 'zapsaného dne' : 'zapsaných dní'} jsi celý výdej pokryla ${l.filter((h) => h.r >= 0.97 && !onlyAlcohol(h.k)).length}×.`
    : 'Sloupce přibydou s prvními zapsanými dny.';
function drawPeriods() {
  const month = span === 365,
    days = [...Array(span === 90 ? 91 : 366)].map((_, i) => shift(now(), i - (span === 90 ? 90 : 365))).map(covered),
    parts = month
      ? [...Array(12)].map((_, i) => {
          const m = addMonths(now().slice(0, 7) + '-01', i - 11).slice(0, 7);
          return {
            m,
            l: days.filter((h) => h.k.startsWith(m)),
            t: dt(m + '-01').toLocaleDateString(loc(), { month: 'short' }),
          };
        })
      : [...Array(13)].map((_, i) => {
          const l = days.slice(i * 7, i * 7 + 7);
          return {
            m: l[0].k.slice(0, 7),
            l,
            t: dt(l[0].k).toLocaleDateString(loc(), { day: 'numeric', month: 'numeric' }).replace(/\s/g, ''),
          };
        });
  $('days').innerHTML =
    '<div class="goal"><em>celý výdej</em></div>' +
    parts
      .map(({ m, l, t }) => {
        const done = l.filter((h) => h.b && h.k !== now()),
          r = done.length ? done.reduce((s, h) => s + h.r, 0) / done.length : 0,
          say = `${t} ${done.length ? `průměr ${Math.round(r * 100)} %, zapsáno ${done.length} z ${l.length} dní` : 'bez zápisu'}`;
        return `<button data-mon="${m}" title="${say}" aria-label="${say}"><i style="height:${Math.min(1.3, r) * 120}px"></i><span>${t}</span></button>`;
      })
      .join('');
  $('hist').textContent = summary(days.filter((h) => h.b && h.k !== now()));
}
function drawTrend() {
  document.querySelectorAll('[data-tr]').forEach((b) => b.setAttribute('aria-selected', +b.dataset.tr === span));
  $('days').classList.toggle('long', span !== 14);
  $('trnote').textContent =
    span === 14
      ? 'Nízký sloupec může znamenat i nedopsaný den. Klepnutím den otevřeš.'
      : 'Sloupec je průměr zapsaných dní. Klepnutím otevřeš měsíc v Kalendáři.';
  if (span !== 14) return drawPeriods();
  const D = [...Array(14)].map((_, i) => shift(now(), i - 13)),
    H = D.map(covered);
  $('days').innerHTML =
    '<div class="goal"><em>celý výdej</em></div>' +
    H.map(
      (h) =>
        `<button data-day="${h.k}" class="${h.k === day ? 'sel ' : ''}${h.k === now() ? 'now' : ''}" title="${dt(h.k).toLocaleDateString(loc())}: ${h.b ? Math.round(h.r * 100) + ' %' : 'bez zápisu'}" aria-label="${dt(h.k).toLocaleDateString(loc())}, ${h.b ? 'pokryto ' + Math.round(h.r * 100) + ' procent' : 'bez zápisu'}"><i style="height:${Math.min(1.3, h.r) * 120}px"></i><span>${dt(h.k).getDate()}.</span></button>`,
    ).join('');
  $('hist').textContent = summary(H.filter((h) => h.b && h.k !== now()));
}
