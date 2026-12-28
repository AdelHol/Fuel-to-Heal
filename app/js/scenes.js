// Themes: one day, one sport, chosen in Tělo. The mountain is visible whole, other tracks scroll sideways.
const TRACK = 2400,
  ROAD_Y = 346;
const WING =
    '<path d="M-26 -30L6 -4M54 -30L22 -4M2 -38L10 -4M26 -38L18 -4" stroke="#f4f9fc" stroke-width="2" fill="none"/>' +
    px(-8, -9, 4, 2, '#ff6b81') +
    px(-5, -11, 5, 3, '#ffd95a') +
    px(0, -12, 7, 3, '#19cfa9') +
    px(7, -11, 5, 3, '#ffd95a') +
    px(11, -9, 4, 2, '#ff6b81'),
  CAMP =
    '<ellipse cx="38" cy="2" rx="62" ry="6" fill="#0d1a2e" opacity=".3"/><ellipse cx="-24" cy="-8" rx="26" ry="16" fill="#ffd95a" opacity=".22"/>' +
    '<path d="M0 0l42-62 42 62z" fill="#ff6b81"/><path d="M42 -62l42 62H62z" fill="#d44d66"/><path d="M42 -62l-26 62h-8z" fill="#ff93a3"/><path d="M28 0l14-34 14 34z" fill="#13233f"/><path d="M42 -34l14 34h-8z" fill="#27406b"/><path d="M40 -70h4v10h-4z" fill="#f4f9fc"/><g transform="translate(-34 -20)">' +
    px(-1, 3.5, 6, 1, '#4a2f22') +
    px(0, 4, 4, 1, '#7a4a32') +
    px(0, 0.5, 4, 3, '#ff6b81') +
    px(0.5, -1, 3, 4, '#ff9d4d') +
    px(1, -2, 2, 5, '#ffd95a') +
    px(1.5, 1, 1, 2, '#fff6cf') +
    '</g>';
// Fixed randomness, so the landscape looks the same after every redraw.
const noise = (i, seed = 0) => {
  const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
// Mountain by pixel rows: sunny left side, shaded right side, rugged ridge and jagged snow line.
function peak(x, y, w, h, c, snow, seed = 1, step = 4) {
  const out = { sun: '', dark: '', snow: '', cold: '', spot: '', deep: '' },
    fingers = [...Array(9)].map((_, i) => 0.17 + noise(i, seed) * 0.17),
    row = (k, a, b, yy) => {
      if (b > a) out[k] += `M${Math.round(a)} ${yy}H${Math.round(b)}v${step}H${Math.round(a)}z`;
    };
  let ridge = 0;
  for (let i = 0; i * step < h; i++) {
    const t = (i * step + step / 2) / h,
      yy = y + i * step,
      a = x - w * t + (noise(i >> 1, seed) - 0.5) * 7,
      b = x + w * t + (noise(i >> 1, seed + 9) - 0.5) * 7;
    ridge += (noise(i >> 2, seed + 5) - 0.42) * 7;
    const mid = Math.max(a, Math.min(b, x + ridge));
    row('sun', a, mid, yy);
    row('dark', mid, b, yy);
    if (snow && t < 0.36)
      fingers.forEach((lim, j) => {
        if (t > lim) return;
        const p = a + ((b - a) * j) / 9,
          q = a + ((b - a) * (j + 1)) / 9;
        row('snow', p, Math.min(q, mid), yy);
        row('cold', Math.max(p, mid), q, yy);
      });
    // Rock bands and outcrops.
    if (i % 3 === 0 && t > 0.3)
      for (let j = 0; j < 3; j++) {
        const len = 6 + noise(i + j, seed + 3) * w * 0.09,
          p = a + noise(i * 3 + j, seed + 7) * (mid - a - len),
          q = mid + noise(i * 5 + j, seed + 8) * (b - mid - len);
        if (mid - a > len) row('spot', p, p + len, yy);
        if (b - mid > len) row('deep', q, q + len, yy);
      }
  }
  const p = (d, f) => (d ? `<path d="${d}" fill="${f}"/>` : '');
  return `<g shape-rendering="crispEdges">${p(out.sun, c)}${p(out.dark, shade(c, -0.22))}${p(out.spot, shade(c, 0.1))}${p(out.deep, shade(c, -0.34))}${p(out.snow, snow)}${p(out.cold, snow && shade(snow, -0.16))}</g>`;
}
const cloud = (x, y, o, c = '#e8eef6') =>
    `<g transform="translate(${x} ${y})" opacity="${o}"><path d="M32 0h36v6h20v8h24v8h22v8h12v8H0v-8h10v-8h14V8h8z" fill="${c}"/><path d="M0 30h146v8H0zM54 22h36v8H54z" fill="${shade(c, -0.14)}"/></g>`,
  tree = (x, y, z = 1) =>
    `<g transform="translate(${x} ${y}) scale(${z})"><ellipse cx="2" cy="1" rx="17" ry="3.5" fill="#0d1a2e" opacity=".28"/><path d="M-3 -9h6v9h-6z" fill="#6b4630"/><path d="M1 -9h2v9h-2z" fill="#4a2f22"/><path d="M0 -50l9 14h-5l9 14h-5l8 13h-32l8-13h-5l9-14h-5z" fill="#1f5236"/><path d="M0 -50l9 14h-5l9 14h-5l8 13H2l3-13H1l2-14H0z" fill="#143524"/><path d="M-3 -40h4v3h-6zM-7 -26h7v3h-9zM-10 -13h8v3h-10z" fill="#357a4e"/></g>`,
  // Broadleaf tree for meadows and the park.
  oak = (x, y, z = 1) =>
    `<g transform="translate(${x} ${y}) scale(${z})" shape-rendering="crispEdges"><ellipse cx="2" cy="1" rx="19" ry="3.5" fill="#0d1a2e" opacity=".28"/><path d="M-3 -18h7v18h-7z" fill="#6b4630"/><path d="M1 -18h3v18h-3z" fill="#4a2f22"/><path d="M-10 -50h20v4h6v6h5v14h-5v6h-7v4h-18v-4h-7v-6h-5v-14h5v-6h6z" fill="#3b7d46"/><path d="M10 -46h6v6h5v14h-5v6h-7v4h-14v-6h12v-8h6z" fill="#28603a"/><path d="M-8 -46h10v4h-10zM-15 -36h7v4h-7zM-2 -33h7v4h-7z" fill="#5ea65a"/></g>`,
  bird = (x, y) => `<path d="M${x} ${y}h4v3h4v3h4v-3h4v-3h4v3h-4v3h-4v3h-4v-3h-4v-3h-4z" fill="#c9d8e6" opacity=".8"/>`,
  SKY = `<g shape-rendering="crispEdges">${[...Array(34)].map((_, i) => `<path d="M${Math.round(noise(i, 2) * 1196)} ${Math.round(noise(i, 3) * 90)}h${i % 5 ? 2 : 4}v${i % 5 ? 2 : 4}h-${i % 5 ? 2 : 4}z" fill="#fff" opacity="${(0.25 + noise(i, 4) * 0.5).toFixed(2)}"/>`).join('')}<path d="M868 16h40v8h24v8h12v12h8v48h-8v12h-12v8h-24v8h-40v-8h-24v-8h-12v-12h-8v-48h8v-12h12v-8h24z" fill="#ffe9a3" opacity=".16"/><path d="M872 36h32v4h12v12h4v32h-4v12h-12v4h-32v-4h-12v-12h-4v-32h4v-12h12z" fill="#ffe08a"/><path d="M876 44h24v4h8v8h4v24h-4v8h-8v4h-24v-4h-8v-8h-4v-24h4v-8h8z" fill="#fff6cf"/>${cloud(140, 60, 0.8)}${cloud(985, 90, 0.65)}${cloud(330, 20, 0.5)}${cloud(690, 8, 0.35)}${bird(486, 62)}${bird(512, 74)}${bird(742, 96)}</g>`;
// Grass tufts and flowers between y and y + h.
const grass = (from, to, step, y, h, c = '#5a9a52') =>
  `<g shape-rendering="crispEdges">${[...Array(Math.floor((to - from) / step))]
    .map((_, i) => {
      const x = Math.round(from + i * step + noise(i, y) * step),
        z = Math.round(y + noise(i, y + 1) * h);
      return i % 7 === 3
        ? `<path d="M${x} ${z}h4v4h-4z" fill="${['#ffd95a', '#f4f9fc', '#ff8fa0'][i % 3]}"/><path d="M${x + 1} ${z + 4}h2v4h-2z" fill="${c}"/>`
        : `<path d="M${x} ${z}h2v6h-2zM${x + 4} ${z - 3}h2v9h-2zM${x + 8} ${z + 1}h2v5h-2z" fill="${c}"/>`;
    })
    .join('')}</g>`;
const GROUND = `<path d="M0 388L190 356L390 380L560 368L760 384L950 354L1200 376V430H0z" fill="#3f6f43"/><path d="M0 388L190 356L390 380L560 368L760 384L950 354L1200 376v7L950 361L760 391L560 375L390 387L190 363L0 395z" fill="#5a8f56"/><path d="M0 412L420 398L800 410L1200 394V430H0z" fill="#234a2d"/>${grass(0, 1200, 26, 384, 16)}${grass(0, 1200, 34, 412, 14, '#3a6b40')}${[60, 96, 150, 352, 388, 846, 890, 1080, 1124].map((x, i) => (i % 4 === 2 ? oak : tree)(x, 392 + (i % 3) * 8, 0.95 + (i % 3) * 0.12)).join('')}`;
// Evenly spaced scenery, a small shift makes it look less mechanical.
const every = (from, to, step, f) =>
  [...Array(Math.ceil((to - from) / step))]
    .map((_, i) => f(from + i * step + ((i * 37) % 5) * step * 0.07, i))
    .join('');
const band = (y, h, c) => `<path d="M-700 ${y}H3200V${y + h}H-700z" fill="${c}"/>`;
const label = (x, y, t, c = '#13233f', s = 20) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Courier Prime,Courier New,monospace" font-weight="700" font-size="${s}" fill="${c}">${t}</text>`;
const START = `<path d="M127 ${ROAD_Y - 92}h6v96h-6z" fill="#f4f9fc"/><path d="M90 ${ROAD_Y - 96}h80v30h-80z" fill="#ffd95a"/>${label(130, ROAD_Y - 75, 'START')}`;
// Finish gate, the banner turns green once the whole expenditure is covered.
const GATE = `<path d="M${TRACK - 92} ${ROAD_Y - 186}h10v190h-10zM${TRACK + 82} ${ROAD_Y - 186}h10v190h-10z" fill="#f4f9fc"/><path id="h_flag" d="M${TRACK - 92} ${ROAD_Y - 192}h184v34h-184z"/>${label(TRACK, ROAD_Y - 167, 'CÍL', '#13233f', 28)}${[...Array(46)].map((_, i) => `<path d="M${TRACK - 92 + (i % 23) * 8} ${ROAD_Y - 158 + (i > 22 ? 8 : 0)}h8v8h-8z" fill="${i % 2 ? '#f4f9fc' : '#13233f'}"/>`).join('')}`;
// Distance signs, usually at quarters of the track, above the figure's head.
const posts = (km, at) =>
  at
    .map((q) => {
      const x = q * TRACK;
      return `<path d="M${x - 3} ${ROAD_Y - 122}h6v116h-6z" fill="#f4f9fc"/><path d="M${x - 44} ${ROAD_Y - 150}h88v28h-88z" fill="#f4f9fc"/>${label(x, ROAD_Y - 130, (q * km).toLocaleString(loc(), { maximumFractionDigits: km < 10 ? 1 : 0 }) + ' km')}`;
    })
    .join('');
const house = (x, i) => {
  const w = 56 + ((i * 29) % 4) * 12,
    h = 64 + ((i * 53) % 7) * 15,
    n = Math.floor((w - 10) / 16),
    c = ['#3d6381', '#35556f', '#44597a', '#2f4f66'][i % 4],
    y = 290 - h;
  return (
    `<g shape-rendering="crispEdges"><path d="M${x} ${y}h${w}v${h}h${-w}z" fill="${c}"/><path d="M${x + w - 8} ${y}h8v${h}h-8z" fill="${shade(c, -0.25)}"/><path d="M${x - 3} ${y - 4}h${w + 6}v6h${-w - 6}z" fill="${shade(c, 0.18)}"/>` +
    (i % 5 === 2
      ? `<path d="M${x - 4} ${y - 4}l${w / 2 + 4} -42l${w / 2 + 4} 42z" fill="#d0647a"/><path d="M${x + w / 2} ${y - 46}l${w / 2 + 4} 42h${-w / 3}z" fill="#a34a60"/><path d="M${x + w / 2 - 1} ${y - 58}h3v14h-3z" fill="#f4f9fc"/>`
      : i % 3 === 1
        ? `<path d="M${x + 12} ${y - 26}h3v24h-3zM${x + 7} ${y - 20}h13v2h-13z" fill="#a9bccd"/>`
        : i % 3 === 0
          ? `<path d="M${x + w - 28} ${y - 16}h14v14h-14z" fill="${shade(c, -0.15)}"/>`
          : '') +
    [...Array(Math.floor((h - 12) / 18) * n)]
      .map((_, j) => {
        const a = x + 9 + (j % n) * 16,
          b = y + 12 + Math.floor(j / n) * 18,
          on = noise(i * 31 + j, 6);
        return `<path d="M${a} ${b}h8v10h-8z" fill="${on > 0.62 ? '#ffe9a3' : on > 0.52 ? '#ffc978' : shade(c, -0.32)}"/><path d="M${a} ${b + 10}h8v2h-8z" fill="${shade(c, 0.14)}"/>`;
      })
      .join('') +
    '</g>'
  );
};
// Street lamp with light.
const lamp = (x) =>
  `<g shape-rendering="crispEdges"><ellipse cx="${x + 16}" cy="${ROAD_Y - 104}" rx="26" ry="20" fill="#ffe9a3" opacity=".22"/><path d="M${x} ${ROAD_Y - 112}h4v96h-4zM${x} ${ROAD_Y - 114}h20v4h-20z" fill="#22364d"/><path d="M${x + 10} ${ROAD_Y - 110}h12v7h-12z" fill="#fff2b8"/></g>`;
const fan = (x, i) => {
  const c = ['#ff6b81', '#ffd95a', '#19cfa9', '#c6aee0', '#6bb8e0'][i % 5],
    hair = ['#6b3f2a', '#2f211c', '#e8c465', '#d9622b'][(i * 3) % 4],
    skin = ['#f2c9a4', '#c98f66', '#f6d5b5'][i % 3],
    arm = i % 2 ? -8 : 15;
  return `<g transform="translate(${x} ${ROAD_Y - 58})" shape-rendering="crispEdges"><path d="M0 36h5v13h-5zM8 36h5v13h-5z" fill="#27406b"/><path d="M-3 12h19v25h-19z" fill="${c}"/><path d="M10 14h6v23h-6z" fill="${shade(c, -0.2)}"/><path d="M${arm} -4h5v20h-5z" fill="${shade(c, -0.1)}"/><path d="M${arm} -9h5v6h-5z" fill="${skin}"/><path d="M0 0h13v12h-13z" fill="${skin}"/><path d="M-1 -3h15v5h-15zM-1 0h3v8h-3z" fill="${hair}"/><path d="M4 5h2v3h-2zM9 5h2v3h-2z" fill="#0d1a2e"/><path d="M5 9h5v2h-5z" fill="#b5524e"/></g>`;
};
// Farm between the hills.
const barn = (x, y) =>
  `<g transform="translate(${x} ${y})" shape-rendering="crispEdges"><path d="M0 -22h40v22h-40z" fill="#e8dcc4"/><path d="M30 -22h10v22h-10z" fill="#c4b594"/><path d="M-4 -22l24 -18 24 18z" fill="#c9576b"/><path d="M20 -40l24 18h-16z" fill="#a34a60"/><path d="M14 -13h10v13h-10z" fill="#6b4630"/><path d="M4 -16h6v6h-6z" fill="#27406b"/></g>`;
// Spectators don't stand in front of the marathon signs.
const clearOfPosts = (x) => [10, 20, 30, 40].every((k) => Math.abs((k / 42.2) * TRACK - x) >= 60);
const SCENES = [
  {
    name: 'Hora',
    trail: [
      [462, 372],
      [664, 318],
      [532, 256],
      [654, 196],
      [572, 144],
      [600, 84],
    ],
    pose: 'walk',
    top: 'Vrchol',
    to: 'na vrchol',
    say: { camp: 'je v táboře pod horou', climb: 'stoupá na horu', goal: 'stojí na vrcholu', fly: 'letí nad horou' },
  },
  {
    name: 'Maraton',
    km: 42.2,
    marks: [10, 20, 30, 40].map((k) => k / 42.2),
    pose: 'run',
    say: { camp: 'čeká na startu maratonu', climb: 'běží maraton', goal: 'doběhl do cíle', fly: 'letí nad cílem' },
    far: () => every(-100, 1700, 150, (x, i) => peak(x, 200 + (i % 3) * 14, 170, 100, '#5585ad', '', i)),
    mid: () => every(-100, 2300, 84, house) + band(288, 60, '#4d8050'),
    near: () =>
      band(296, 140, '#3f6f43') +
      band(296, 5, '#5a9a52') +
      grass(-600, 3100, 36, 306, 22) +
      every(-560, 3100, 210, (x, i) => (i % 3 ? oak : tree)(x, 324, 1.35 + (i % 3) * 0.2)) +
      every(-480, 3100, 420, lamp) +
      every(330, 2300, 260, (x, i) => (clearOfPosts(x) ? fan(x, i) : '')) +
      '<g id="h_fans">' +
      every(2130, 2290, 34, (x, i) => (clearOfPosts(x) ? fan(x, i) : '')) +
      every(2510, 2700, 34, fan) +
      '</g>' +
      band(ROAD_Y - 14, 44, '#5b6670') +
      band(ROAD_Y - 14, 3, '#dfeaf0') +
      band(ROAD_Y - 11, 4, '#48525c') +
      every(
        -680,
        3100,
        58,
        (x, i) => `<path d="M${x} ${ROAD_Y + (i % 4) * 7}h${8 + (i % 3) * 6}v2h${-8 - (i % 3) * 6}z" fill="#6d7984"/>`,
      ) +
      band(ROAD_Y + 24, 3, '#dfeaf0') +
      band(ROAD_Y + 27, 5, '#3a434c') +
      grass(-600, 3100, 30, ROAD_Y + 38, 8),
  },
  {
    name: 'Kolo',
    km: 120,
    pose: 'bike',
    marks: [20, 40, 80, 100].map((k) => k / 120),
    say: { camp: 'čeká na startu s kolem', climb: 'jede na kole', goal: 'dojel do cíle', fly: 'letí nad cílem' },
    far: () => every(-100, 1700, 240, (x, i) => peak(x, 130 + (i % 3) * 24, 240, 180, '#5585ad', '#eaf2f8', i)),
    mid: () =>
      every(
        -200,
        2300,
        260,
        (x, i) =>
          `<ellipse cx="${x}" cy="320" rx="230" ry="${66 + (i % 3) * 16}" fill="${['#5a8f56', '#7ba05b', '#4d8050'][i % 3]}"/><ellipse cx="${x - 40}" cy="${322 - (i % 3) * 12}" rx="150" ry="46" fill="#fff" opacity=".07"/>${[0, 1, 2, 3].map((k) => `<path d="M${x - 90 + k * 44} ${276 + (k % 2) * 3}h30v3h-30z" fill="#fff" opacity=".12"/>`).join('')}`,
      ) +
      every(
        -150,
        2300,
        310,
        (x, i) => (i % 2 ? oak : tree)(x, 276, 0.8) + tree(x + 28, 280, 0.65) + (i % 2 ? barn(x + 90, 288) : ''),
      ),
    near: () =>
      band(300, 130, '#4d8050') +
      band(300, 5, '#6ba55c') +
      grass(-600, 3100, 40, 308, 12) +
      every(
        -640,
        3100,
        46,
        (x, i) =>
          `<path d="M${x} ${320 + (i % 2) * 4}h22v4h-22z" fill="#e3c65b"/><path d="M${x + 4} ${315 + (i % 2) * 4}h2v5h-2zM${x + 11} ${313 + (i % 2) * 4}h2v7h-2zM${x + 17} ${315 + (i % 2) * 4}h2v5h-2z" fill="#f2dc86"/>`,
      ) +
      every(-560, 3100, 390, (x, i) => (i % 2 ? tree : oak)(x, 328, 1.7)) +
      band(ROAD_Y - 14, 4, '#8c7a55') +
      band(ROAD_Y - 10, 42, '#4a545e') +
      band(ROAD_Y - 10, 3, '#dfeaf0') +
      band(ROAD_Y + 29, 3, '#dfeaf0') +
      grass(-600, 3100, 30, ROAD_Y + 38, 8) +
      every(-660, 3100, 90, (x) => `<path d="M${x} ${ROAD_Y + 20}h44v4h-44z" fill="#f4f9fc"/>`),
  },
];
for (const s of SCENES) {
  if (!s.trail) {
    s.top = 'Cíl';
    s.to = 'do cíle';
    continue;
  }
  s.legs = s.trail.slice(1).map((q, i) => Math.hypot(q[0] - s.trail[i][0], q[1] - s.trail[i][1]));
  s.len = s.legs.reduce((a, b) => a + b);
}
// A chosen theme applies every day. Without one they alternate by date, always the same for a given day.
const sceneOf = (k) =>
  SCENES[look.sc] ? look.sc : ((gapd('2026-12-23', k) % SCENES.length) + SCENES.length) % SCENES.length;
const FIG =
  '<ellipse id="h_shadow" ry="4" fill="#0d1a2e" opacity=".32"/><g id="h_fig" shape-rendering="crispEdges"><g id="h_move"></g></g>';
// First goal on the route: basal expenditure. Only a stop, the day's goal is at the end.
const STOP = `<g id="h_stop" shape-rendering="crispEdges"><path d="M-2 -50h4v50h-4z" fill="#f4f9fc"/><g id="h_stopb"><path id="h_stopf" d="M2 -50h64v22h-64z"/>${label(34, -34, '1. cíl', '#13233f', 15)}</g></g>`;
function mountain(s) {
  return `<g class="mt">${SKY}
 ${peak(170, 170, 210, 230, '#6f9cc0', '', 3)}${peak(1080, 170, 220, 230, '#6f9cc0', '', 4)}${peak(400, 130, 230, 270, '#5585ad', '#d5e4f0', 5)}${peak(835, 140, 230, 260, '#5585ad', '#d5e4f0', 6)}
 <path d="M0 300H1200V400H0z" fill="#bcd6e8" opacity=".12"/>${peak(270, 240, 190, 170, '#42657e', '#e6f0f7', 7)}${peak(960, 230, 200, 180, '#42657e', '#e6f0f7', 8)}
 ${peak(600, 76, 262, 332, '#39586c', '#f8fbfd', 12)}
 <path d="M0 340H1200V400H0z" fill="#bcd6e8" opacity=".1"/>
 <polyline points="${s.trail}" fill="none" stroke="#0d1a2e" stroke-width="8" stroke-linejoin="round" opacity=".25"/><polyline points="${s.trail}" fill="none" stroke="#f1e3c0" stroke-width="4" stroke-dasharray="6 7" opacity=".9"/><g id="h_path"></g>${STOP}</g>${GROUND}
 <g class="mt"><g shape-rendering="crispEdges"><path d="M598 34h4v48h-4z" fill="#f4f9fc"/><path id="h_flag" d="M602 34h34v8h-8v8h8v8h-34z"/><path d="M602 54h34v4h-34z" fill="#0d1a2e" opacity=".2"/></g><g id="h_end" transform="translate(600 50)" shape-rendering="crispEdges">${theEnd(5, 2)}</g><g id="h_camp" transform="translate(520 404)">${CAMP}</g>${FIG}</g>`;
}
function course(s) {
  return `${GROUND}<g class="mt">${SKY}<g id="w_far">${s.far()}</g><g id="w_mid">${s.mid()}</g><g id="w_near">${s.near()}<g shape-rendering="crispEdges">${START}${posts(s.km, s.marks)}${GATE}${STOP}</g><g id="h_path"></g><g id="h_end" transform="translate(${TRACK} ${ROAD_Y - 78})" shape-rendering="crispEdges">${theEnd(7, 3)}</g><g id="h_camp" transform="translate(-160 ${ROAD_Y + 2})">${CAMP}</g></g>${FIG}
 <path d="M0 398H1200V430H0z" fill="#234a2d"/>${grass(0, 1200, 34, 402, 20, '#3a6b40')}<g id="h_mini"></g></g>`;
}
const scenery = (i) => (SCENES[i].trail ? mountain(SCENES[i]) : course(SCENES[i]));
