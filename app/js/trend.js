function drawTrend() {
  const D = [...Array(14)].map((_, i) => shift(now(), i - 13)),
    H = D.map((k) => {
      const a = target(k),
        b = eaten(k).kcal;
      return { k, b, r: a && b ? b / a.kcal : 0 };
    });
  $('days').innerHTML =
    '<div class="goal"><em>celý výdej</em></div>' +
    H.map(
      (h) =>
        `<button data-day="${h.k}" class="${h.k === day ? 'sel ' : ''}${h.k === now() ? 'now' : ''}" title="${dt(h.k).toLocaleDateString('cs-CZ')}: ${h.b ? Math.round(h.r * 100) + ' %' : 'bez zápisu'}" aria-label="${dt(h.k).toLocaleDateString('cs-CZ')}, ${h.b ? 'pokryto ' + Math.round(h.r * 100) + ' procent' : 'bez zápisu'}"><i style="height:${Math.min(1.3, h.r) * 120}px"></i><span>${dt(h.k).getDate()}.</span></button>`,
    ).join('');
  const lg = H.filter((h) => h.b && h.k !== now());
  $('hist').textContent = lg.length
    ? `Z ${lg.length} ${lg.length === 1 ? 'zapsaného dne' : 'zapsaných dní'} jsi celý výdej pokryla ${lg.filter((h) => h.r >= 0.97 && !onlyAlcohol(h.k)).length}×.`
    : 'Sloupce přibydou s prvními zapsanými dny.';
}
