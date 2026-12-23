// Postavičky: kostra z úseček se převede na čtverečky, každý sport má několik snímků pohybu.
const INK = {
  skin: '#f2c9a4',
  hair: '#6b3f2a',
  dark: '#13233f',
  shirt: '#ffd95a',
  red: '#ff6b81',
  teal: '#19cfa9',
  white: '#f4f9fc',
};
// Díl: [barva, poloměr, x1, y1, x2, y2] v síti čtverečků. Pozdější díl překrývá dřívější.
function sprite(parts, size) {
  const cells = new Map();
  for (const [c, r, x1, y1, x2 = x1, y2 = y1] of parts) {
    const dx = x2 - x1,
      dy = y2 - y1,
      l = dx * dx + dy * dy;
    for (let y = Math.floor(Math.min(y1, y2) - r); y <= Math.max(y1, y2) + r; y++)
      for (let x = Math.floor(Math.min(x1, x2) - r); x <= Math.max(x1, x2) + r; x++) {
        const t = l ? Math.max(0, Math.min(1, ((x + 0.5 - x1) * dx + (y + 0.5 - y1) * dy) / l)) : 0;
        if (Math.hypot(x + 0.5 - x1 - t * dx, y + 0.5 - y1 - t * dy) <= r) cells.set(x + ',' + y, c);
      }
  }
  const by = {};
  for (const [k, c] of cells) {
    const [x, y] = k.split(',').map(Number);
    by[c] = (by[c] || '') + `M${x * size} ${y * size}h${size}v${size}h${-size}z`;
  }
  return Object.entries(by)
    .map(([c, d]) => `<path fill="${c}" d="${d}"/>`)
    .join('');
}
const swing = (x, y, len, deg) => [
  x + len * Math.sin((deg * Math.PI) / 180),
  y + len * Math.cos((deg * Math.PI) / 180),
];
// Končetina ze dvou dílů. Úhel 0 míří dolů, kladný dopředu.
function limb(x, y, l1, a1, l2, a2, c1, c2, r) {
  const m = swing(x, y, l1, a1),
    e = swing(...m, l2, a2);
  return {
    end: e,
    parts: [
      [c1, r, x, y, ...m],
      [c2, r * 0.9, ...m, ...e],
    ],
  };
}
const leg = (x, y, a, b, c = INK.dark) => {
  const l = limb(x, y, 6, a, 6.2, b, c, INK.skin, 1.35);
  return [
    ...l.parts,
    [
      INK.red,
      1.2,
      ...l.end,
      l.end[0] + 2.2 * Math.cos((b * Math.PI) / 360),
      l.end[1] - 2.2 * Math.sin((b * Math.PI) / 360),
    ],
  ];
};
const arm = (x, y, a, b) => limb(x, y, 4.2, a, 4.2, b, INK.shirt, INK.skin, 0.95).parts;
const head = (x, y, cap) => [
  [INK.hair, 1, x - 2.4, y + 0.3, x - 4.6, y + 2.4],
  [INK.skin, 2.5, x, y],
  [INK.hair, 1.1, x - 1.8, y - 1.2, x - 1.6, y + 0.8],
  [cap, 1.2, x - 1.6, y - 2.2, x + 1.2, y - 2.2, 'cap'],
  [cap, 0.6, x + 1.2, y - 1.6, x + 3.4, y - 1.6, 'cap'],
  [INK.dark, 0.5, x + 1.5, y + 0.1],
];
const torso = (x1, y1, x2, y2, c = INK.shirt) => [[c, 2.4, x1, y1, x2, y2]];
// Alkohol panáčka zestaří: 1 prošedivělé vlasy, 2 šedé vlasy a drdol, 3 stařena v šátku, ohnutá a o holi.
const ageOf = (alk) => (alk <= 0 ? 0 : alk < 150 ? 1 : alk < 350 ? 2 : 3);
const GREY = ['', '#a08d80', '#d5d8dd', '#eef0f3'];
function aged(parts, age, how) {
  if (!age) return parts;
  const bent = age > 2 && how !== 'low',
    bow = (x, y) => (bent && y < 15 ? [x + (15 - y) * 0.42, y + (15 - y) * 0.2] : [x, y]),
    at = parts.find((p) => p[0] === INK.skin && p[1] >= 2.4),
    out = parts
      .filter((p) => !(age > 1 && p[6] === 'cap'))
      .map(([c, w, x1, y1, x2 = x1, y2 = y1]) => [c === INK.hair ? GREY[age] : c, w, ...bow(x1, y1), ...bow(x2, y2)]);
  if (age < 2 || !at) return out;
  const [x, y] = bow(at[2], at[3]);
  if (age === 2) out.push([GREY[2], 1, x - 1.2, y - 2.2, x + 1, y - 2.2], [GREY[2], 1.5, x - 3.4, y - 1.4]);
  else
    out.push(
      ['#8e5bb5', 1.3, x - 1.8, y - 1.9, x + 0.8, y - 2.3],
      ['#8e5bb5', 1.3, x - 2.2, y - 1.2, x - 1.6, y + 2],
      ['#8e5bb5', 0.8, x - 1, y + 2.6, x + 1, y + 2.8],
      [GREY[3], 0.6, x + 0.8, y - 1.2, x + 1.8, y - 1],
    );
  if (bent && how === 'foot')
    out.push(
      ['#8a5a35', 0.7, x + 5, 15, x + 6, 28],
      ['#8a5a35', 0.7, x + 3, 14.6, x + 5, 14.6],
      [INK.skin, 0.9, x - 1, 13, x + 3.4, 15],
    );
  return out;
}
// Snímky se střídají v CSS, bez animací zůstane první.
const film = (frames, size, age, how) =>
  frames.map((f, i) => `<g class="fr fr${i}">${sprite(aged(f, age, how), size)}</g>`).join('');

const RUN = [
  [48, 20, -30, -85, -50, 40, 45, 135],
  [12, -8, 22, -80, -20, 70, 15, 105],
  [-30, -85, 48, 20, 45, 135, -50, 40],
  [22, -80, 12, -8, 15, 105, -20, 70],
].map(([a, b, c, d, e, f, g, h], i) => {
  const y = i % 2 ? 0.6 : 0;
  return [
    ...arm(15, 9 + y, g, h),
    ...leg(13, 16 + y, c, d),
    ...leg(13, 16 + y, a, b),
    ...torso(15, 9.5 + y, 13.2, 15 + y),
    [INK.white, 1.2, 14.3, 12 + y],
    ...head(16.5, 4 + y, INK.teal),
    ...arm(15, 9 + y, e, f),
  ];
});
// Koleno z polohy kyčle a šlapky.
function knee(h, f, l) {
  const dx = f[0] - h[0],
    dy = f[1] - h[1],
    d = Math.hypot(dx, dy),
    k = Math.sqrt(Math.max(0, l * l - (d * d) / 4)) / d;
  return [h[0] + dx / 2 + dy * k, h[1] + dy / 2 - dx * k];
}
const wheel = (x, y, a) => [
  [INK.white, 5.9, x, y],
  ['#2b3a4d', 4.7, x, y],
  ...[a, a + 90].map((g) => ['#8fa3b5', 0.5, ...swing(x, y, 4.4, g), ...swing(x, y, 4.4, g + 180)]),
  [INK.white, 0.9, x, y],
];
const BIKE = [0, 90, 180, 270].map((a) => {
  const hip = [11, 9.5],
    bb = [14, 21.5],
    pedal = (g) => {
      const f = swing(...bb, 2.6, g),
        k = knee(hip, f, 6.9);
      return [
        [INK.dark, 1.4, ...hip, ...k],
        [INK.skin, 1.2, ...k, ...f],
        [INK.teal, 1, f[0] - 0.4, f[1], f[0] + 1.6, f[1]],
      ];
    };
  return [
    ...wheel(5, 22, a / 4),
    ...wheel(25, 22, a / 4),
    ...pedal(90 - a + 180),
    [INK.red, 0.9, 5, 22, 11.5, 13],
    [INK.red, 0.9, 5, 22, ...bb],
    [INK.red, 0.9, ...bb, 11, 12],
    [INK.red, 0.9, 11.5, 13, 21.5, 12.5],
    [INK.red, 0.9, ...bb, 21.5, 13],
    [INK.red, 0.9, 21, 11, 25, 22],
    [INK.dark, 0.8, 21, 11, 24, 11],
    [INK.dark, 0.9, 8.8, 11.4, 12.4, 11.4],
    ...pedal(90 - a),
    ...torso(12, 8.2, 18, 5),
    ...head(21.5, 2, INK.teal),
    [INK.shirt, 0.95, 18.2, 6, 20.4, 8.6],
    [INK.skin, 0.95, 20.4, 8.6, 23.6, 10.4],
  ];
});
// Kraul: ruka se točí kolem ramene, co je pod hladinou, zakryje voda.
const SWIM = [150, 85, 10, 215].map((a, i) => {
  const s = [18, 22],
    e = swing(...s, 4.4, a),
    h = swing(...e, 4.4, a - (i === 3 ? 50 : 25));
  return [
    [INK.skin, 1.2, 3, 23.5 + (i % 2), 9, 23],
    [INK.skin, 1.2, 3, 24.5 - (i % 2), 9, 23.5],
    [INK.dark, 2.1, 8.5, 23, 17.5, 22.2],
    [INK.skin, 2.4, 22, 21.4],
    [INK.red, 1.6, 21.2, 20, 22.4, 19.8, 'cap'],
    [INK.dark, 0.6, 23.4, 21.2, 24.2, 21.2],
    [INK.skin, 1.15, ...s, ...e],
    [INK.skin, 1.05, ...e, ...h],
    ['#3f8fbd', 1.4, -1, 26.4, 30, 26.4],
    ['#3f8fbd', 1.4, -1, 28.4, 30, 28.4],
    ['#dff3fb', 0.6, i % 2 ? -3 : -1, 25, 16, 25],
    ['#dff3fb', 0.6, 20, 25, i % 2 ? 29 : 31, 25],
    ['#dff3fb', 0.7, 1, 22 - (i % 2) * 2],
    ['#dff3fb', 0.7, 4, 20.5 + (i % 2)],
  ];
});
const SKI = [
  [38, 12, -28, -48, 62, 95, -48, -30],
  [14, -10, -4, -22, 25, 55, 5, 40],
  [-28, -48, 38, 12, -48, -30, 62, 95],
  [-4, -22, 14, -10, 5, 40, 25, 55],
].map(([a, b, c, d, e, f, g, h]) => {
  const side = (la, lb, aa, ab, c) => {
    const l = limb(12.5, 15.5, 5.8, la, 6, lb, c, c, 1.4),
      m = limb(16, 9.5, 4, aa, 4, ab, INK.teal, INK.teal, 1),
      [x] = l.end;
    return {
      leg: [
        ...l.parts,
        [INK.dark, 1.2, x, 26.4, x + 2, 26.4],
        [INK.red, 0.6, x - 7, 28, x + 9, 28],
        [INK.red, 0.6, x + 9, 28, x + 10.5, 26.8],
      ],
      arm: [['#dfeaf0', 0.5, ...m.end, m.end[0] - 5, 28], ...m.parts, [INK.dark, 1, ...m.end]],
    };
  };
  const near = side(a, b, e, f, INK.dark),
    far = side(c, d, g, h, '#22385c');
  return [
    ...far.arm,
    ...far.leg,
    ...near.leg,
    ...torso(16, 10, 13, 15, INK.teal),
    ...head(18, 4.5, INK.red),
    ...near.arm,
  ];
});
const HIKE = [
  [35, 5, -20, -40],
  [8, -8, 18, -50],
  [-20, -40, 35, 5],
  [18, -50, 8, -8],
].map(([a, b, c, d], i) => [
  ['#dfeaf0', 0.55, 21, 12, 20 + (i % 2) * 2, 28],
  ...leg(13, 16, c, d, '#22385c'),
  ...leg(13, 16, a, b),
  [INK.teal, 2.9, 10, 9, 9.6, 13.5],
  [INK.red, 1, 8, 7.5, 11.5, 7.5],
  ...torso(14.5, 9.5, 13.2, 15),
  ...head(16, 4, INK.red),
  ...arm(14.8, 9, 30, 85),
]);
const STAND = [
    ...leg(12, 16, -8, 0),
    ...leg(14, 16, 8, 0),
    ...arm(12, 9, -15, 5),
    ...torso(13, 9.5, 13, 15),
    ...head(13.5, 4, INK.red),
    ...arm(14.4, 9, 15, 25),
  ],
  CHEER = [
    ...arm(11.6, 9, 215, 190),
    ...leg(12, 16, -14, -4),
    ...leg(14, 16, 14, 4),
    ...torso(13, 9.5, 13, 15),
    ...head(13.5, 4, INK.teal),
    ...arm(14.6, 9, 145, 170),
  ];
const px = (x, y, w, h, c) => `<rect x="${x * 4}" y="${y * 4}" width="${w * 4}" height="${h * 4}" fill="${c}"/>`;
