// Regenerace a pohyb z Garminu: hodnoty dne vedle vlastního průměru a graf posledních 30 dní.
// Klíč, název, jednotka, počet desetinných míst. Čas se ukládá v minutách.
const RECS = [
  [
    'Spánek',
    ['slm', 'Celkem', 'min'],
    ['score', 'Skóre spánku', ''],
    ['deep', 'Hluboký', 'min'],
    ['light', 'Lehký', 'min'],
    ['rem', 'REM', 'min'],
    ['awake', 'Vzhůru', 'min'],
    ['nap', 'Zdřímnutí', 'min'],
  ],
  [
    'Srdce a dech',
    ['hrv', 'HRV v noci', 'ms'],
    ['rhr', 'Klidový tep', ''],
    ['hmax', 'Nejvyšší tep', ''],
    ['resp', 'Dechů za minutu', '', 1],
    ['spo2', 'Okysličení krve', '%'],
    ['vo2', 'VO2max', '', 1],
  ],
  [
    'Stres a energie',
    ['stress', 'Stres přes den', ''],
    ['bbmax', 'Body Battery nejvyšší', ''],
    ['bbmin', 'Body Battery nejnižší', ''],
  ],
  [
    'Pohyb',
    ['steps', 'Kroky', ''],
    ['floors', 'Patra', ''],
    ['imod', 'Střední zátěž', 'min'],
    ['ivig', 'Vysoká zátěž', 'min'],
    ['active', 'Aktivní kalorie', 'kcal'],
    ['total', 'Celkové kalorie', 'kcal'],
  ],
];
const HRVS = { BALANCED: 'vyrovnané', UNBALANCED: 'nevyrovnané', LOW: 'nízké', POOR: 'velmi nízké' },
  RECG = { slm: 'Spánek', hrv: 'HRV', rhr: 'Klidový tep', stress: 'Stres', bbmax: 'Body Battery', steps: 'Kroky' };
let recg = 'slm';
const recOf = (k, id) => {
    const w = well[k];
    if (!w) return null;
    // Starší záznamy mají délku spánku jen jako text.
    const t = id === 'slm' && w.slm == null && String(w.sleep || '').match(/(\d+) h (\d+)/),
      v = t ? t[1] * 60 + +t[2] : w[id];
    return typeof v === 'number' && !(v === 0 && /^(hrv|rhr|slm)$/.test(id)) ? v : null;
  },
  recVal = (v, unit, dec) =>
    unit === 'min' && v >= 60
      ? `${Math.floor(v / 60)} h ${String(Math.round(v % 60)).padStart(2, '0')} min`
      : v.toLocaleString(loc(), { maximumFractionDigits: dec || 0 }) + (unit ? ' ' + unit : '');
function recAvg(k, id) {
  const v = [...Array(30)].map((_, i) => recOf(shift(k, -1 - i), id)).filter((x) => x != null);
  return v.length > 4 ? v.reduce((a, b) => a + b) / v.length : null;
}
function drawRec() {
  const w = well[day];
  const groups = RECS.map(([name, ...rows]) => {
    const l = rows.map(([id, t, u, d]) => [t, recOf(day, id), recAvg(day, id), u, d]).filter((x) => x[1] != null);
    return l.length
      ? `<tr><th scope="rowgroup" colspan="3">${name}</th></tr>` +
          l
            .map(
              ([t, v, a, u, d]) =>
                `<tr><td>${t}</td><td>${recVal(v, u, d)}</td><td>${a == null ? '–' : recVal(a, u, d)}</td></tr>`,
            )
            .join('')
      : '';
  }).join('');
  // Chybějící noc se přizná a ukáže se poslední známá, jinak spánek ze stránky beze slova zmizí.
  const lastNight = Object.keys(well)
      .filter((k) => k < day && recOf(k, 'slm') != null)
      .sort()
      .pop(),
    // Den bez dat nabídne poslední den, který data má.
    lastDay = Object.keys(well)
      .filter((k) => k < day && RECS.some(([, ...r]) => r.some(([id]) => recOf(k, id) != null)))
      .sort()
      .pop(),
    noSleep =
      recOf(day, 'slm') != null
        ? ''
        : `<p><b>Spánek</b><br><span>Za tuhle noc ho Garmin zatím neposlal.</span>${lastNight ? ` <span>Poslední je z ${dm(lastNight)}:</span> <b>${recVal(recOf(lastNight, 'slm'), 'min')}</b> <button data-rday="${lastNight}">Ukázat tu noc</button>` : ''}</p>`;
  $('rec').innerHTML = groups
    ? noSleep +
      `<table class="rec"><thead><tr><td></td><td>Tento den</td><td>Tvůj průměr</td></tr></thead><tbody>${groups}</tbody></table>` +
      (w.from && w.to ? `<p class="note"><span>Spánek od–do</span> <b>${esc(w.from)}–${esc(w.to)}</b></p>` : '') +
      (HRVS[w.hrvs] ? `<p class="note"><span>HRV podle Garminu</span> <b>${HRVS[w.hrvs]}</b></p>` : '') +
      '<p class="note">Průměr je z předchozích 30 dní. Hodnoty z hodinek jsou odhad, sleduj hlavně, jak se mění proti tvému obvyklému.</p>'
    : live || garminAt
      ? '<p><span>Pro tento den Garmin nic neposlal.</span>' +
        (lastDay
          ? ` <span>Poslední data jsou z ${dm(lastDay)}.</span> <button data-rday="${lastDay}">Ukázat ten den</button>`
          : '') +
        '</p>'
      : 'Čekám na Garmin.';
  drawRecChart();
}
function drawRecChart() {
  const ks = [...Array(30)].map((_, i) => shift(now(), i - 29)),
    has = Object.keys(RECG).filter((id) => ks.filter((k) => recOf(k, id) != null).length > 1),
    box = $('recbox');
  box.hidden = !has.length;
  if (!has.length) return;
  if (!has.includes(recg)) recg = has[0];
  $('recseg').innerHTML = has
    .map((id) => `<button data-rg="${id}" aria-pressed="${id === recg}">${RECG[id]}</button>`)
    .join('');
  const [, , unit, dec] = RECS.flatMap((g) => g.slice(1)).find((r) => r[0] === recg),
    v = ks.map((k) => recOf(k, recg)),
    ok = v.filter((x) => x != null),
    lo0 = Math.min(...ok),
    hi0 = Math.max(...ok),
    pad = (hi0 - lo0 || hi0 || 1) * 0.15,
    lo = Math.max(0, lo0 - pad),
    hi = hi0 + pad,
    x = (i) => 8 + (i * 584) / 29,
    y = (n) => 150 - ((n - lo) / (hi - lo || 1)) * 130,
    mean = ok.reduce((a, b) => a + b) / ok.length;
  let d = '';
  v.forEach((n, i) => n != null && (d += `${i && v[i - 1] != null ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`));
  $('recchart').innerHTML =
    `<line x1="8" x2="592" y1="${y(mean)}" y2="${y(mean)}" stroke="var(--track)" stroke-width="2" stroke-dasharray="6 6"/><path d="${d}" fill="none" stroke="var(--teal)" stroke-width="2.5" stroke-linejoin="round"/>` +
    v
      .map((n, i) =>
        n == null
          ? ''
          : `<circle cx="${x(i)}" cy="${y(n)}" r="${ks[i] === day ? 6 : 4}" fill="${ks[i] === day ? 'var(--c)' : 'var(--teal)'}"/><rect data-rd="${ks[i]}" x="${x(i) - 10}" y="0" width="20" height="160" fill="transparent"><title>${dm(ks[i])}: ${recVal(n, unit, dec)}</title></rect>`,
      )
      .join('');
  const at = ks.indexOf(day),
    k = at >= 0 && v[at] != null ? day : ks[v.findLastIndex((n) => n != null)];
  $('recsay').innerHTML =
    `<b>${dm(k)}: ${recVal(recOf(k, recg), unit, dec)}</b><br><span>Průměr za 30 dní</span> <b>${recVal(mean, unit, dec)}</b><br><span>Rozmezí</span> <b>${recVal(lo0, unit, dec)} – ${recVal(hi0, unit, dec)}</b>`;
}
$('rec').onclick = (ev) => {
  const d = ev.target.closest('[data-rday]')?.dataset.rday;
  if (d) {
    day = d;
    draw();
  }
};
$('recbox').onclick = (ev) => {
  const g = ev.target.closest('[data-rg]')?.dataset.rg,
    d = ev.target.dataset.rd;
  if (g) {
    recg = g;
    drawRecChart();
  } else if (d) {
    day = d;
    draw();
  }
};
// Podrobnosti tréninku, jen to, co hodinky poslaly.
const actMore = (a) =>
  [
    a.km && `${a.km.toLocaleString(loc(), { maximumFractionDigits: 2 })} km`,
    a.asc && `+${nf(a.asc)} m`,
    a.kmh &&
      (a.g === 'run'
        ? `${Math.floor(60 / a.kmh)}:${String(Math.floor(((60 / a.kmh) % 1) * 60)).padStart(2, '0')} min/km`
        : a.km && `${cz(a.kmh)} km/h`),
    a.watt && `${nf(a.watt)} W`,
    a.hr && `♥ ${a.hr}${a.max ? '/' + a.max : ''}`,
    a.load && `load ${nf(a.load)}`,
  ].filter(Boolean);
