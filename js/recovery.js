// Recovery and movement from Garmin: the day's values next to the own average and a 30-day chart. Key, name, unit,
// decimals. Time is stored in minutes.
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
    // Older records have sleep duration only as text.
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
  // Say when a night is missing and show the last known one, or sleep would silently vanish.
  const lastNight = Object.keys(well)
      .filter((k) => k < day && recOf(k, 'slm') != null)
      .sort()
      .pop(),
    // A day without data offers the last day that has some.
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
// Round axis limits with at most four steps, for time in quarters or whole hours.
function recScale(from, to, unit) {
  const steps =
    unit === 'min'
      ? [15, 30, 60, 120, 180, 240, 360]
      : [1, 2, 5].flatMap((n) => [n, n * 10, n * 100, n * 1e3, n * 1e4]);
  const step = steps.sort((a, b) => a - b).find((n) => Math.ceil(to / n) - Math.floor(from / n) <= 4) || to,
    lo = Math.floor(from / step) * step;
  return [lo, Math.max(lo + step, Math.ceil(to / step) * step), step];
}
let recW = 0;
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
    mean = ok.reduce((a, b) => a + b) / ok.length,
    // Totals are bars from zero, the rest is a line zoomed to its range.
    bars = ['slm', 'steps'].includes(recg),
    [lo, hi, step] = recScale(bars ? 0 : lo0, hi0, unit),
    ticks = [...Array(Math.round((hi - lo) / step) + 1)].map((_, i) => lo + i * step),
    name = (n) =>
      unit === 'min' ? (step % 60 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : n / 60 + ' h') : nf(n),
    // Drawn in real pixels, so the texts stay readable on a phone.
    W = Math.round(box.querySelector('.recwrap').clientWidth) || 600,
    H = 240,
    left = 10 + 7.5 * Math.max(...ticks.map((n) => name(n).length)),
    band = (W - left - 16) / 30,
    x = (i) => left + (i + 0.5) * band,
    y = (n) => H - 34 - ((n - lo) / (hi - lo)) * (H - 64),
    text = (a, b, anchor, t, cls = '') => `<text x="${a}" y="${b}" text-anchor="${anchor}" class="${cls}">${t}</text>`,
    line = (x1, y1, x2, y2, cls) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
  recW = W;
  let d = '';
  v.forEach((n, i) => n != null && (d += `${i && v[i - 1] != null ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`));
  const sel = ks.indexOf(day),
    mark = (n, i) =>
      n == null
        ? ''
        : bars
          ? `<rect class="${i === sel ? 'sel' : ''}" x="${x(i) - band * 0.36}" y="${y(n)}" width="${band * 0.72}" height="${Math.max(1, y(0) - y(n))}"/>`
          : `<circle class="${i === sel ? 'sel' : ''}" cx="${x(i)}" cy="${y(n)}" r="${i === sel ? 6 : 3.5}"/>`;
  $('recchart').setAttribute('viewBox', `0 0 ${W} ${H}`);
  $('recchart').innerHTML =
    ticks.map((n) => line(left, y(n), W, y(n), 'grid') + text(left - 6, y(n) + 4, 'end', name(n))).join('') +
    // A date every seven days, counted back from today.
    ks
      .map((k, i) =>
        (29 - i) % 7
          ? ''
          : line(x(i), H - 34, x(i), H - 27, 'tick') +
            text(
              x(i),
              H - 10,
              'middle',
              dt(k).toLocaleDateString(loc(), { day: 'numeric', month: 'numeric' }).replace(/\s/g, ''),
            ),
      )
      .join('') +
    (bars ? '' : `<path d="${d}"/>`) +
    v.map(mark).join('') +
    line(left, y(mean), W, y(mean), 'mean') +
    (sel >= 0 && v[sel] != null
      ? line(x(sel), 20, x(sel), y(v[sel]), 'tick') +
        text(Math.min(W - 45, Math.max(left + 45, x(sel))), 14, 'middle', recVal(v[sel], unit, dec), 'val')
      : '') +
    ks
      .map(
        (k, i) =>
          `<rect class="hit" data-rd="${k}" x="${x(i) - band / 2}" y="0" width="${band}" height="${H}"><title>${dm(k)}: ${v[i] == null ? '–' : recVal(v[i], unit, dec)}</title></rect>`,
      )
      .join('');
  const at = ks.indexOf(day),
    k = at >= 0 && v[at] != null ? day : ks[v.findLastIndex((n) => n != null)];
  $('recsay').innerHTML =
    `<b>${dm(k)}: ${recVal(recOf(k, recg), unit, dec)}</b><br><i class="dash"></i><span>Průměr za 30 dní</span> <b>${recVal(mean, unit, dec)}</b><br><span>Rozmezí</span> <b>${recVal(lo0, unit, dec)} – ${recVal(hi0, unit, dec)}</b>`;
}
$('rec').onclick = (ev) => {
  const d = ev.target.closest('[data-rday]')?.dataset.rday;
  if (d) {
    day = d;
    draw();
  }
};
new ResizeObserver(([e]) => {
  const w = Math.round(e.contentRect.width);
  if (w && w !== recW) drawRecChart();
}).observe(document.querySelector('.recwrap'));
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
// Workout details, only what the watch sent.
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
