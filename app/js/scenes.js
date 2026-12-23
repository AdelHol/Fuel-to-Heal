// Motivy dne: hora, maraton a triatlon. Každý má cestu ke 100 % výdeje, kulisy, postavičku a svoje texty.
const px = (x, y, w, h, c) => `<rect x="${x * 4}" y="${y * 4}" width="${w * 4}" height="${h * 4}" fill="${c}"/>`;
const CLIMBER =
  px(2, 0, 3, 1, '#ff6b81') +
  px(1, 1, 5, 1, '#ff6b81') +
  px(2, 2, 3, 2, '#f2c9a4') +
  px(1, 4, 4, 4, '#ffd95a') +
  px(-1, 4, 2, 4, '#19cfa9') +
  px(5, 5, 2, 1, '#f2c9a4') +
  px(1, 8, 2, 3, '#13233f') +
  px(4, 8, 1.5, 3, '#13233f') +
  px(1, 11, 2, 1, '#4a2f22') +
  px(4, 11, 2, 1, '#4a2f22');
const STICK = px(7, 3, 0.5, 9, '#f4f9fc'),
  WING =
    '<path d="M-26 -30L6 -4M54 -30L22 -4M2 -38L10 -4M26 -38L18 -4" stroke="#f4f9fc" stroke-width="2" fill="none"/>' +
    px(-8, -9, 4, 2, '#ff6b81') +
    px(-5, -11, 5, 3, '#ffd95a') +
    px(0, -12, 7, 3, '#19cfa9') +
    px(7, -11, 5, 3, '#ffd95a') +
    px(11, -9, 4, 2, '#ff6b81'),
  CAMP =
    '<path d="M498 402l26-38 26 38z" fill="#ff6b81"/><path d="M516 402l8-20 8 20z" fill="#13233f"/>' +
    '<g transform="translate(476 390)">' +
    px(-1, 2, 5, 1, '#4a2f22') +
    px(0, 0, 3, 2, '#ff6b81') +
    px(1, -1, 1, 2, '#ffd95a') +
    '</g>';
const flipLegs =
    px(2, 8, 2, 2, '#13233f') +
    px(0, 9, 2, 1.5, '#13233f') +
    px(-1, 9, 1, 2, '#ff6b81') +
    px(4, 8, 2, 2, '#13233f') +
    px(5, 10, 1.5, 1.5, '#13233f') +
    px(5, 11, 3, 1, '#ff6b81'),
  RUNNER =
    px(2, 0, 3, 1, '#19cfa9') +
    px(1, 1, 6, 1, '#19cfa9') +
    px(2, 2, 3, 2, '#f2c9a4') +
    px(1, 4, 4, 4, '#ffd95a') +
    px(2, 5, 2, 2, '#fff') +
    px(-1, 5, 2, 1, '#f2c9a4') +
    px(5, 4, 1, 2, '#f2c9a4') +
    px(6, 3, 1, 2, '#f2c9a4') +
    flipLegs,
  wheel = (x) =>
    `<rect x="${x}" y="28" width="18" height="18" rx="9" fill="none" stroke="#f4f9fc" stroke-width="4"/><rect x="${x + 7}" y="35" width="4" height="4" fill="#f4f9fc"/>`,
  CYCLIST =
    wheel(-12) +
    wheel(22) +
    '<path d="M-3 37L8 24H26L14 37zM26 24L31 37M26 24L28 18" fill="none" stroke="#ff6b81" stroke-width="4"/>' +
    px(3, 1, 4, 2, '#19cfa9') +
    px(4, 3, 3, 1.5, '#f2c9a4') +
    px(1, 4, 5, 2.5, '#ffd95a') +
    px(6, 5, 1.5, 1, '#f2c9a4') +
    px(1, 6, 2, 2, '#13233f') +
    px(2, 7.5, 1.5, 2, '#f2c9a4'),
  SWIMMER =
    px(3, 6, 3, 1.5, '#ff6b81') +
    px(3, 7.5, 3, 1.5, '#f2c9a4') +
    px(0, 8, 3, 1.5, '#13233f') +
    px(6, 6, 1, 2, '#f2c9a4') +
    px(7, 5, 2, 1, '#f2c9a4') +
    px(9, 6, 1, 2, '#f2c9a4') +
    px(-3, 9.5, 14, 1, '#dff3fb') +
    px(-1, 11, 9, 1, '#9fd3e8');
const tri = (x, y, w, h, c, cap) =>
    `<path d="M${x - w} ${y + h}L${x} ${y}L${x + w} ${y + h}z" fill="${c}"/>` +
    (cap
      ? `<path d="M${x} ${y}l${w * 0.24} ${h * 0.24}l${-w * 0.1} ${-h * 0.03}l${-w * 0.1} ${h * 0.07}l${-w * 0.09} ${-h * 0.07}l${-w * 0.19} ${h * 0.03}z" fill="${cap}"/>`
      : ''),
  cloud = (x, y, o, c = '#e8eef6') =>
    `<g transform="translate(${x} ${y})" fill="${c}" opacity="${o}"><path d="M24 0h72v12h24v12h24v14H0V24h24z"/></g>`,
  tree = (x, y) =>
    `<path d="M${x} ${y - 40}l9 14h-5l9 14h-5l8 12h-32l8-12h-5l9-14h-5z" fill="#143524"/><path d="M${x - 3} ${y}h6v8h-6z" fill="#4a2f22"/>`,
  SKY = `<g shape-rendering="crispEdges"><path d="M860 40h56v56h-56z" fill="#ffe9a3"/><path d="M868 48h40v40h-40z" fill="#fff6cf"/>${cloud(140, 66, 0.75)}${cloud(985, 96, 0.6)}${cloud(330, 24, 0.45)}</g>`,
  GROUND = `<path d="M0 388L190 356L390 380L560 368L760 384L950 354L1200 376V430H0z" fill="#3f6f43"/><path d="M0 412L420 398L800 410L1200 394V430H0z" fill="#234a2d"/>${[60, 96, 150, 352, 388, 846, 890, 1080, 1124].map((x, i) => tree(x, 380 + (i % 3) * 8)).join('')}`;
// Cílová brána, barva pruhu se mění po doplnění celého výdeje.
const gate = (x, y) =>
  `<g shape-rendering="crispEdges"><path d="M${x - 40} ${y - 74}h6v76h-6zM${x + 34} ${y - 74}h6v76h-6z" fill="#f4f9fc"/><path id="h_flag" d="M${x - 40} ${y - 78}h80v14h-80z"/>${[...Array(20)].map((_, i) => `<path d="M${x - 40 + (i % 10) * 8} ${y - 64 + (i > 9 ? 6 : 0)}h8v6h-8z" fill="${(i + (i > 9)) % 2 ? '#f4f9fc' : '#13233f'}"/>`).join('')}</g>`;
const road = (pts, c, w) =>
  `<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts}" fill="none" stroke="#dfeaf0" stroke-width="3" stroke-dasharray="8 12" opacity=".8"/>`;
// Věžáky a dvě špičaté věže na obzoru: x, šířka, výška.
const CITY = [
  [0, 70, 60],
  [76, 48, 92],
  [130, 60, 50],
  [196, 40, 112],
  [242, 66, 70],
  [314, 50, 96],
  [370, 58, 58],
  [434, 36, 78],
  [476, 60, 42],
  [664, 56, 46],
  [726, 40, 86],
  [772, 62, 60],
  [840, 46, 104],
  [892, 70, 66],
  [968, 44, 90],
  [1018, 66, 54],
  [1090, 46, 108],
  [1142, 58, 72],
];
const city = (y) =>
  CITY.map(
    ([x, w, h], i) =>
      `<path d="M${x} ${y - h}h${w}v${h}h${-w}z" fill="${i % 2 ? '#35556f' : '#2d4757'}"/>` +
      [...Array(Math.floor((h - 14) / 16) * Math.floor((w - 8) / 14))]
        .map((_, j) => {
          const n = Math.floor((w - 8) / 14);
          return (i * 7 + j * 5) % 3
            ? ''
            : `<path d="M${x + 8 + (j % n) * 14} ${y - h + 10 + Math.floor(j / n) * 16}h6v8h-6z" fill="#ffe9a3"/>`;
        })
        .join('') +
      (i === 3 || i === 12 ? `<path d="M${x} ${y - h}l${w / 2} -34l${w / 2} 34z" fill="#ff6b81"/>` : ''),
  ).join('');
const MTN = [
    [462, 372],
    [664, 318],
    [532, 256],
    [654, 196],
    [572, 144],
    [600, 84],
  ],
  COURSE = [
    [462, 372],
    [736, 340],
    [464, 290],
    [736, 246],
    [470, 206],
    [600, 164],
  ];
const field = '<path d="M0 158H1200V430H0z" fill="#3f6f43"/><path d="M0 158H1200V166H0z" fill="#5a8f56"/>';
const crowd = [
  [420, 184],
  [402, 192],
  [436, 178],
  [660, 178],
  [680, 184],
  [700, 190],
  [770, 262],
  [784, 254],
  [420, 306],
  [434, 314],
]
  .map(
    ([x, y], i) =>
      `<path d="M${x} ${y}h8v8h-8z" fill="#f2c9a4"/><path d="M${x - 2} ${y + 8}h12v12h-12z" fill="${['#ff6b81', '#ffd95a', '#19cfa9', '#c6aee0'][i % 4]}"/>`,
  )
  .join('');
const SCENES = [
  {
    name: 'Hora',
    trail: MTN,
    fly: [700, 172],
    figure: () => CLIMBER + STICK,
    top: 'Vrchol',
    to: 'na vrchol',
    note: () => '',
    say: { camp: 'je v táboře pod horou', climb: 'stoupá na horu', goal: 'stojí na vrcholu', fly: 'letí nad horou' },
    draw: () => `${SKY}
 ${tri(170, 170, 210, 230, '#5f8fb5')}${tri(400, 130, 230, 270, '#5585ad', '#c4d9ea')}${tri(835, 140, 230, 260, '#5585ad', '#c4d9ea')}${tri(1080, 170, 220, 230, '#5f8fb5')}${tri(270, 240, 190, 170, '#3c5b72', '#e6f0f7')}${tri(960, 230, 200, 180, '#3c5b72', '#e6f0f7')}
 ${tri(600, 76, 262, 330, '#2d4757')}<path d="M600 76L862 406H640L618 300l22-60-30-70z" fill="#22394a"/><path d="M600 76l52 66-22-7-18 19-16-22-20 16-10-13-22 11z" fill="#f4f9fc"/>
 <polyline points="${MTN}" fill="none" stroke="#dfeaf0" stroke-width="4" stroke-dasharray="4 10" opacity=".85"/>`,
    front:
      '<g shape-rendering="crispEdges"><path d="M598 34h4v48h-4z" fill="#f4f9fc"/><path id="h_flag" d="M602 34h34v8h-8v8h8v8h-34z"/></g>',
  },
  {
    name: 'Maraton',
    trail: COURSE,
    fly: [716, 150],
    figure: () => RUNNER,
    top: 'Cíl',
    to: 'do cíle',
    note: (s) => `, ${(s * 42.2).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} z 42,2 km`,
    say: {
      camp: 'čeká před startem maratonu',
      climb: 'běží maraton',
      goal: 'je v cíli maratonu',
      fly: 'letí nad cílem',
    },
    draw: () =>
      `${SKY}<g shape-rendering="crispEdges">${city(160)}</g>${field}${road(COURSE, '#5b6670', 26)}${[330, 366, 834, 884, 250, 950].map((x, i) => tree(x, 210 + (i % 3) * 52)).join('')}<g shape-rendering="crispEdges">${crowd}</g>`,
    front: '',
  },
  {
    name: 'Triatlon',
    trail: COURSE,
    fly: [716, 150],
    figure: (s) => (s < 0.223 ? SWIMMER : s < 0.671 ? CYCLIST : RUNNER),
    top: 'Cíl',
    to: 'do cíle',
    note: (s) => ', ' + (s < 0.223 ? 'plavání' : s < 0.671 ? 'kolo' : 'běh'),
    say: {
      camp: 'čeká na břehu před startem triatlonu',
      climb: 'závodí v triatlonu',
      goal: 'je v cíli triatlonu',
      fly: 'letí nad cílem',
    },
    draw: () =>
      `${SKY}${tri(250, 84, 230, 90, '#5f8fb5')}${tri(470, 104, 190, 70, '#5585ad')}${tri(800, 92, 230, 80, '#5585ad')}${tri(1040, 80, 230, 90, '#5f8fb5')}${field}
 <path d="M0 322L180 306L430 326L620 312L790 318L1000 304L1200 320V430H0z" fill="#e6cf95"/><path d="M0 332L180 316L430 336L620 322L778 328L1000 314L1200 330V430H0z" fill="#3f8fbd"/>
 <path d="M330 430V392L400 384L470 380L560 390L610 404V430z" fill="#3f6f43"/><path d="M80 352h70v5h-70zM250 366h50v5h-50zM560 338h44v5h-44zM610 374h60v5h-60zM860 344h70v5h-70zM1010 364h60v5h-60z" fill="#8cc8e2"/>
 ${[520, 580, 640, 700].map((x) => `<path d="M${x} ${382 - (x - 462) * 0.117}h10v10h-10z" fill="#ff6b81"/>`).join('')}
 ${road(COURSE.slice(1, 4), '#5b6670', 26)}${road(COURSE.slice(3), '#b98a5a', 22)}${[330, 372, 834, 884, 250, 950].map((x, i) => tree(x, 210 + (i % 3) * 34)).join('')}`,
    front: '',
  },
];
for (const s of SCENES) {
  s.legs = s.trail.slice(1).map((q, i) => Math.hypot(q[0] - s.trail[i][0], q[1] - s.trail[i][1]));
  s.len = s.legs.reduce((a, b) => a + b);
}
// Každý den má svůj motiv, při návratu na stejný den zůstane stejný.
const sceneOf = (k) => ((gapd('2026-01-01', k) % 3) + 3) % 3;
const FOG = `<g id="h_fog"><g class="drift">${cloud(430, 170, 1, '#b79bd6')}${cloud(610, 226, 1, '#a488c9')}</g><g class="drift back">${cloud(560, 118, 1, '#c6aee0')}${cloud(470, 290, 1, '#a488c9')}${cloud(650, 316, 1, '#b79bd6')}</g></g>`;
// Hora stojí za loukou, závody se běží po ní.
function scenery(i) {
  const s = SCENES[i],
    back = `<g class="mt">${s.draw()}${i ? '' : '<g id="h_path"></g>'}</g>`;
  return `${i ? GROUND + back : back + GROUND}
 <g class="mt">${i ? '<path d="M0 412L420 398L800 410L1200 394V430H0z" fill="#234a2d"/><g id="h_path"></g>' + gate(...s.trail.at(-1)) : ''}${s.front}<g shape-rendering="crispEdges"><g id="h_camp">${CAMP}</g><g id="h_fig"><g id="h_move"></g></g>${FOG}</g></g>`;
}
