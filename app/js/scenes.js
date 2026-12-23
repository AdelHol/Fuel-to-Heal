// Motivy dne: jeden den, jeden sport, viz ROTATION. Hora je vidět celá, ostatní tratě ubíhají ze strany.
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
    '<path d="M0 0l42-62 42 62z" fill="#ff6b81"/><path d="M28 0l14-34 14 34z" fill="#13233f"/><g transform="translate(-34 -20)">' +
    px(-1, 3, 6, 1.5, '#4a2f22') +
    px(0, 0, 4, 3, '#ff6b81') +
    px(1, -2, 2, 4, '#ffd95a') +
    '</g>';
const tri = (x, y, w, h, c, cap) =>
    `<path d="M${x - w} ${y + h}L${x} ${y}L${x + w} ${y + h}z" fill="${c}"/>` +
    (cap
      ? `<path d="M${x} ${y}l${w * 0.24} ${h * 0.24}l${-w * 0.1} ${-h * 0.03}l${-w * 0.1} ${h * 0.07}l${-w * 0.09} ${-h * 0.07}l${-w * 0.19} ${h * 0.03}z" fill="${cap}"/>`
      : ''),
  cloud = (x, y, o, c = '#e8eef6') =>
    `<g transform="translate(${x} ${y})" fill="${c}" opacity="${o}"><path d="M24 0h72v12h24v12h24v14H0V24h24z"/></g>`,
  tree = (x, y, z = 1, snow) =>
    `<g transform="translate(${x} ${y}) scale(${z})"><path d="M0 -48l9 14h-5l9 14h-5l8 12h-32l8-12h-5l9-14h-5z" fill="#143524"/>${snow ? '<path d="M0 -48l9 14h-18zM-4 -34h8l5 8h-18zM-4 -20h8l4 6h-16z" fill="#f4f9fc"/>' : ''}<path d="M-3 -8h6v8h-6z" fill="#4a2f22"/></g>`,
  SKY = `<g shape-rendering="crispEdges"><path d="M860 40h56v56h-56z" fill="#ffe9a3"/><path d="M868 48h40v40h-40z" fill="#fff6cf"/>${cloud(140, 66, 0.75)}${cloud(985, 96, 0.6)}${cloud(330, 24, 0.45)}</g>`,
  GROUND = `<path d="M0 388L190 356L390 380L560 368L760 384L950 354L1200 376V430H0z" fill="#3f6f43"/><path d="M0 412L420 398L800 410L1200 394V430H0z" fill="#234a2d"/>${[60, 96, 150, 352, 388, 846, 890, 1080, 1124].map((x, i) => tree(x, 388 + (i % 3) * 8)).join('')}`;
// Pravidelně rozmístěné kulisy, malý posun dělá řadu méně strojovou.
const every = (from, to, step, f) =>
  [...Array(Math.ceil((to - from) / step))]
    .map((_, i) => f(from + i * step + ((i * 37) % 5) * step * 0.07, i))
    .join('');
const band = (y, h, c) => `<path d="M-700 ${y}H3200V${y + h}H-700z" fill="${c}"/>`;
const label = (x, y, t, c = '#13233f', s = 20) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Courier Prime,Courier New,monospace" font-weight="700" font-size="${s}" fill="${c}">${t}</text>`;
const START = `<path d="M127 ${ROAD_Y - 92}h6v96h-6z" fill="#f4f9fc"/><path d="M90 ${ROAD_Y - 96}h80v30h-80z" fill="#ffd95a"/>${label(130, ROAD_Y - 75, 'START')}`;
// Cílová brána, pruh zezelená po doplnění celého výdeje.
const GATE = `<path d="M${TRACK - 92} ${ROAD_Y - 186}h10v190h-10zM${TRACK + 82} ${ROAD_Y - 186}h10v190h-10z" fill="#f4f9fc"/><path id="h_flag" d="M${TRACK - 92} ${ROAD_Y - 192}h184v34h-184z"/>${label(TRACK, ROAD_Y - 167, 'CÍL', '#13233f', 28)}${[...Array(46)].map((_, i) => `<path d="M${TRACK - 92 + (i % 23) * 8} ${ROAD_Y - 158 + (i > 22 ? 8 : 0)}h8v8h-8z" fill="${i % 2 ? '#f4f9fc' : '#13233f'}"/>`).join('')}`;
// Cedule s ujetou vzdáleností, obvykle po čtvrtinách trati, nad hlavou panáčka.
const posts = (km, h, at = [0.25, 0.5, 0.75]) =>
  at
    .map((q) => {
      const x = q * TRACK;
      return `<path d="M${x - 3} ${ROAD_Y - h}h6v${h - 6}h-6z" fill="#f4f9fc"/><path d="M${x - 44} ${ROAD_Y - h - 28}h88v28h-88z" fill="#f4f9fc"/>${label(x, ROAD_Y - h - 8, (q * km).toLocaleString('cs-CZ', { maximumFractionDigits: km < 10 ? 1 : 0 }) + ' km')}`;
    })
    .join('');
const house = (x, i) => {
  const w = 56 + ((i * 29) % 4) * 12,
    h = 64 + ((i * 53) % 7) * 15,
    n = Math.floor((w - 10) / 16);
  return (
    `<path d="M${x} ${290 - h}h${w}v${h}h${-w}z" fill="${i % 2 ? '#35556f' : '#2d4757'}"/>` +
    (i % 5 === 2 ? `<path d="M${x} ${290 - h}l${w / 2} -40l${w / 2} 40z" fill="#c9576b"/>` : '') +
    [...Array(Math.floor((h - 12) / 18) * n)]
      .map((_, j) =>
        (i * 7 + j * 5) % 3
          ? ''
          : `<path d="M${x + 10 + (j % n) * 16} ${302 - h + Math.floor(j / n) * 18}h7v9h-7z" fill="#ffe9a3"/>`,
      )
      .join('')
  );
};
const fan = (x, i) => {
  const c = ['#ff6b81', '#ffd95a', '#19cfa9', '#c6aee0'][i % 4];
  return `<g transform="translate(${x} ${ROAD_Y - 58})"><path d="M0 0h12v12h-12z" fill="#f2c9a4"/><path d="M-3 12h18v24h-18zM${i % 2 ? '-9 -6h6v22h-6z' : '15 -6h6v22h-6z'}" fill="${c}"/><path d="M-1 36h6v14h-6zM7 36h6v14h-6z" fill="#13233f"/></g>`;
};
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
    film: (a) => film(HIKE, 2.5, a, 'foot'),
    top: 'Vrchol',
    to: 'na vrchol',
    say: { camp: 'je v táboře pod horou', climb: 'stoupá na horu', goal: 'stojí na vrcholu', fly: 'letí nad horou' },
  },
  {
    name: 'Maraton',
    km: 42.2,
    marks: [10, 20, 30, 40].map((k) => k / 42.2),
    film: (a) => film(RUN, 4, a, 'foot'),
    say: { camp: 'čeká na startu maratonu', climb: 'běží maraton', goal: 'doběhl do cíle', fly: 'letí nad cílem' },
    far: () => every(-100, 1700, 150, (x, i) => tri(x, 210 + (i % 3) * 14, 170, 90, '#5585ad')),
    mid: () => every(-100, 2300, 84, house) + band(288, 60, '#4d8050'),
    near: () =>
      band(296, 140, '#3f6f43') +
      every(-560, 3100, 210, (x, i) => tree(x, 322, 1.3 + (i % 3) * 0.2)) +
      every(330, 2300, 260, fan) +
      every(2130, 2290, 34, fan) +
      every(2510, 2700, 34, fan) +
      band(ROAD_Y - 14, 44, '#5b6670') +
      band(ROAD_Y - 14, 4, '#dfeaf0') +
      band(ROAD_Y + 26, 4, '#dfeaf0'),
  },
  {
    name: 'Kolo',
    km: 120,
    film: (a) => film(BIKE, 4, a, 'low'),
    say: { camp: 'čeká na startu s kolem', climb: 'jede na kole', goal: 'dojel do cíle', fly: 'letí nad cílem' },
    far: () => every(-100, 1700, 240, (x, i) => tri(x, 130 + (i % 3) * 24, 240, 180, '#5585ad', '#dce9f3')),
    mid: () =>
      every(
        -200,
        2300,
        260,
        (x, i) =>
          `<ellipse cx="${x}" cy="320" rx="230" ry="${66 + (i % 3) * 16}" fill="${['#5a8f56', '#7ba05b', '#4d8050'][i % 3]}"/>`,
      ) + every(-150, 2300, 310, (x) => tree(x, 276, 0.8) + tree(x + 26, 280, 0.65)),
    near: () =>
      band(300, 130, '#4d8050') +
      every(-640, 3100, 46, (x, i) => `<path d="M${x} ${318 + (i % 2) * 5}h20v5h-20z" fill="#d9b84c"/>`) +
      every(-560, 3100, 390, (x) => tree(x, 326, 1.7)) +
      band(ROAD_Y - 10, 42, '#4a545e') +
      every(-660, 3100, 90, (x) => `<path d="M${x} ${ROAD_Y + 20}h44v4h-44z" fill="#f4f9fc"/>`),
  },
  {
    name: 'Plavání',
    km: 3.8,
    post: 70,
    film: (a) => film(SWIM, 4, a, 'low'),
    say: { camp: 'čeká na břehu', climb: 'plave závod', goal: 'doplaval do cíle', fly: 'letí nad cílem' },
    far: () => every(-100, 1700, 200, (x, i) => tri(x, 150 + (i % 3) * 22, 230, 150, i % 2 ? '#5f8fb5' : '#5585ad')),
    mid: () =>
      band(270, 40, '#3c6b4a') +
      every(-150, 2300, 62, (x, i) => tree(x, 284, 0.8 + (i % 4) * 0.18)) +
      band(284, 8, '#e6cf95'),
    near: () =>
      band(292, 140, '#3f8fbd') +
      every(-640, 3100, 130, (x, i) => `<path d="M${x} ${304 + (i % 3) * 9}h56v4h-56z" fill="#7dbcdb"/>`) +
      every(-600, 3100, 170, (x, i) => `<path d="M${x} ${380 + (i % 2) * 14}h70v4h-70z" fill="#7dbcdb"/>`) +
      every(190, 2300, 120, (x, i) => `<path d="M${x} 318h16v12h-16z" fill="${i % 2 ? '#f4f9fc' : '#ff6b81'}"/>`) +
      `<path d="M-700 330H60L130 352V440H-700z" fill="#e6cf95"/><path d="M${TRACK - 130} 352L${TRACK - 60} 330H3200V440H${TRACK - 130}z" fill="#e6cf95"/>`,
  },
  {
    name: 'Běžky',
    km: 50,
    film: (a) => film(SKI, 4, a, 'ski'),
    say: { camp: 'čeká na startu s běžkami', climb: 'jede na běžkách', goal: 'dojel do cíle', fly: 'letí nad cílem' },
    far: () => every(-100, 1700, 230, (x, i) => tri(x, 120 + (i % 3) * 26, 250, 190, '#6f93b3', '#f4f9fc')),
    mid: () =>
      every(
        -200,
        2300,
        280,
        (x, i) =>
          `<ellipse cx="${x}" cy="326" rx="250" ry="${62 + (i % 3) * 16}" fill="${i % 2 ? '#cfdfeb' : '#dce8f1'}"/>`,
      ) + every(-150, 2300, 74, (x, i) => tree(x, 284 + (i % 3) * 6, 0.9 + (i % 4) * 0.15, 1)),
    near: () =>
      band(300, 130, '#e8f0f6') +
      every(-560, 3100, 240, (x, i) => tree(x, 330, 1.5 + (i % 3) * 0.25, 1)) +
      band(ROAD_Y + 2, 3, '#a9c2d6') +
      band(ROAD_Y + 12, 3, '#a9c2d6'),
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
// Motivy v denním střídání, zatím hora a maraton. Všechny sporty: [0, 1, 2, 3, 4].
const ROTATION = [0, 1],
  sceneOf = (k) => ROTATION[((gapd('2026-12-23', k) % ROTATION.length) + ROTATION.length) % ROTATION.length];
const FIG = '<g id="h_fig" shape-rendering="crispEdges"><g id="h_move"></g></g>';
function mountain(s) {
  return `<g class="mt">${SKY}
 ${tri(170, 170, 210, 230, '#5f8fb5')}${tri(400, 130, 230, 270, '#5585ad', '#c4d9ea')}${tri(835, 140, 230, 260, '#5585ad', '#c4d9ea')}${tri(1080, 170, 220, 230, '#5f8fb5')}${tri(270, 240, 190, 170, '#3c5b72', '#e6f0f7')}${tri(960, 230, 200, 180, '#3c5b72', '#e6f0f7')}
 ${tri(600, 76, 262, 330, '#2d4757')}<path d="M600 76L862 406H640L618 300l22-60-30-70z" fill="#22394a"/><path d="M600 76l52 66-22-7-18 19-16-22-20 16-10-13-22 11z" fill="#f4f9fc"/>
 <polyline points="${s.trail}" fill="none" stroke="#dfeaf0" stroke-width="4" stroke-dasharray="4 10" opacity=".85"/><g id="h_path"></g></g>${GROUND}
 <g class="mt"><g shape-rendering="crispEdges"><path d="M598 34h4v48h-4z" fill="#f4f9fc"/><path id="h_flag" d="M602 34h34v8h-8v8h8v8h-34z"/></g><g id="h_camp" transform="translate(520 404)">${CAMP}</g>${FIG}</g>`;
}
function course(s) {
  return `${GROUND}<g class="mt">${SKY}<g id="w_far">${s.far()}</g><g id="w_mid">${s.mid()}</g><g id="w_near">${s.near()}<g shape-rendering="crispEdges">${START}${posts(s.km, s.post || 122, s.marks)}${GATE}</g><g id="h_path"></g><g id="h_camp" transform="translate(-160 ${ROAD_Y + 2})">${CAMP}</g></g>${FIG}
 <path d="M0 398H1200V430H0z" fill="#234a2d"/><g id="h_mini"></g></g>`;
}
const scenery = (i) => (SCENES[i].trail ? mountain(SCENES[i]) : course(SCENES[i]));
