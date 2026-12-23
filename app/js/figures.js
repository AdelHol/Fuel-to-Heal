// Panáček: tvary v síti čtverečků, které se samy dostínují a obtáhnou. K tomu avataři, pózy a stárnutí.
const AVATARS = [
  {
    name: 'Původní',
    cap: '#ff6b81',
    shirt: '#ffd95a',
    pack: '#19cfa9',
    skin: '#f2c9a4',
    hair: '#6b3f2a',
    cut: 'short',
  },
  {
    name: 'Hnědý culík',
    cap: '#ff6b81',
    shirt: '#ffd95a',
    pack: '#19cfa9',
    skin: '#f2c9a4',
    hair: '#6b3f2a',
    cut: 'tail',
  },
  {
    name: 'Blond culík',
    cap: '#19cfa9',
    shirt: '#ff6b81',
    pack: '#ffd95a',
    skin: '#f6d5b5',
    hair: '#e8c465',
    cut: 'tail',
  },
  { name: 'Zrzavé vlasy', shirt: '#6bb8e0', pack: '#ff6b81', skin: '#f6d5b5', hair: '#d9622b', cut: 'long' },
  { name: 'Tmavé kudrny', shirt: '#19cfa9', pack: '#ff6b81', skin: '#a8714a', hair: '#3d2a22', cut: 'curly' },
  { name: 'Krátké vlasy', shirt: '#b88be6', pack: '#ffd95a', skin: '#e0ac7e', hair: '#5a3826', cut: 'short' },
  // Pořadí se ukládá, nové postavy proto patří na konec.
  {
    name: 'Dva copánky',
    girl: true,
    shirt: '#ff8fb1',
    pack: '#19cfa9',
    skin: '#f6d5b5',
    hair: '#8a4f2d',
    cut: 'braids',
    skirt: '#8e5bb5',
  },
  {
    name: 'Drdol a čelenka',
    girl: true,
    shirt: '#19cfa9',
    pack: '#ffd95a',
    skin: '#f2c9a4',
    hair: '#4a2c20',
    cut: 'bun',
    band: '#ff6b81',
    pants: '#4b3a78',
  },
  {
    name: 'Dlouhé blond vlasy',
    girl: true,
    shirt: '#8fc7f0',
    pack: '#ff6b81',
    skin: '#f6d5b5',
    hair: '#f0cf72',
    cut: 'long',
    band: '#ff8fb1',
    skirt: '#ff6b81',
  },
  {
    name: 'Zrzavý culík',
    girl: true,
    cap: '#fffdf3',
    shirt: '#b88be6',
    pack: '#19cfa9',
    skin: '#f9dcc0',
    hair: '#d9622b',
    cut: 'tail',
    pants: '#1f6b62',
  },
  {
    name: 'Černé mikádo',
    girl: true,
    shirt: '#ffd95a',
    pack: '#6bb8e0',
    skin: '#f0c79c',
    hair: '#23202c',
    cut: 'bob',
    skirt: '#ff6b81',
  },
  {
    name: 'Kudrny s čelenkou',
    girl: true,
    shirt: '#ff6b81',
    pack: '#ffd95a',
    skin: '#8a5637',
    hair: '#2c1d18',
    cut: 'curly',
    band: '#ffd95a',
    pants: '#6a3f8f',
  },
  {
    name: 'Růžové vlasy',
    girl: true,
    shirt: '#fffdf3',
    pack: '#8e5bb5',
    skin: '#f6d5b5',
    hair: '#ff8fc0',
    cut: 'bob',
    pants: '#33475f',
  },
  {
    name: 'Tmavý cop',
    girl: true,
    cap: '#6bb8e0',
    shirt: '#ff9d5c',
    pack: '#19cfa9',
    skin: '#c98f62',
    hair: '#2f201b',
    cut: 'braids',
    pants: '#27406b',
  },
  { name: 'Vousáč', shirt: '#6bb8e0', pack: '#ffd95a', skin: '#f2c9a4', hair: '#6b3f2a', cut: 'short', beard: true },
  {
    name: 'Kluk s čelenkou',
    shirt: '#ff6b81',
    pack: '#19cfa9',
    skin: '#a8714a',
    hair: '#2c1d18',
    cut: 'short',
    band: '#fffdf3',
  },
];
const NAVY = '#27406b',
  BOOT = '#7a4a32',
  POLE = '#f4f9fc',
  SCARF = '#8e5bb5',
  LINE = '#0d1a2e',
  WOOD = '#a06a3f';
const px = (x, y, w, h, c) => `<rect x="${x * 4}" y="${y * 4}" width="${w * 4}" height="${h * 4}" fill="${c}"/>`;
// Odstín barvy: k > 0 světlejší, k < 0 tmavší.
const shade = (hex, k) =>
  '#' +
  [1, 3, 5]
    .map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16);
      return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))
        .toString(16)
        .padStart(2, '0');
    })
    .join('');
// Tvary v jednotkách panáčka: obdélník, elipsa, úsečka s tloušťkou a kruh kola.
const box = (c, x, y, w, h) => ({ c, b: [x, y, x + w, y + h], in: () => true });
const oval = (c, x, y, rx, ry = rx) => ({
  c,
  b: [x - rx, y - ry, x + rx, y + ry],
  in: (a, b) => ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1,
});
const ring = (c, x, y, r, w) => ({
  c,
  b: [x - r, y - r, x + r, y + r],
  in: (a, b) => Math.abs(Math.hypot(a - x, b - y) - r + w / 2) <= w / 2,
});
const bar = (c, r, x1, y1, x2, y2) => ({
  c,
  b: [Math.min(x1, x2) - r, Math.min(y1, y2) - r, Math.max(x1, x2) + r, Math.max(y1, y2) + r],
  in: (a, b) => {
    const dx = x2 - x1,
      dy = y2 - y1,
      t = Math.max(0, Math.min(1, ((a - x1) * dx + (b - y1) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(a - x1 - t * dx, b - y1 - t * dy) <= r;
  },
});
// Bez stínu a obrysu, pro oči, špice kol a podobné drobnosti.
const flat = (s) => ({ ...s, flat: true });
// Nakreslí tvary do sítě: q čtverečků na jednotku, strana čtverečku je size / q.
function pixels(shapes, size, q) {
  const cells = new Map(),
    s = size / q,
    at = (x, y) => cells.get(x + ',' + y);
  for (const p of shapes)
    for (let y = Math.floor(p.b[1] * q); y < p.b[3] * q; y++)
      for (let x = Math.floor(p.b[0] * q); x < p.b[2] * q; x++) {
        const a = (x + 0.5) / q,
          b = (y + 0.5) / q;
        if (a >= p.b[0] && a <= p.b[2] && b >= p.b[1] && b <= p.b[3] && p.in(a, b)) cells.set(x + ',' + y, p);
      }
  const rows = {},
    put = (c, x, y) => ((rows[c] ||= {})[y] ||= []).push(x);
  for (const [k, p] of cells) {
    const [x, y] = k.split(',').map(Number),
      other = (dx, dy) => at(x + dx, y + dy)?.c !== p.c;
    put(p.flat ? p.c : other(0, 1) || other(1, 0) ? shade(p.c, -0.2) : other(0, -1) ? shade(p.c, 0.25) : p.c, x, y);
    if (!p.flat)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (!at(x + dx, y + dy)) put(LINE, x + dx, y + dy);
  }
  return Object.entries(rows)
    .map(([c, ys]) => {
      let d = '';
      for (const [y, l] of Object.entries(ys)) {
        const xs = [...new Set(l)].sort((a, b) => a - b);
        for (let i = 0; i < xs.length; i++) {
          const from = xs[i];
          while (xs[i + 1] === xs[i] + 1) i++;
          d += `M${from * s} ${y * s}h${(xs[i] - from + 1) * s}v${s}h${(from - xs[i] - 1) * s}z`;
        }
      }
      return `<path fill="${c}" d="${d}"/>`;
    })
    .join('');
}
// Konec úsečky: úhel 0 míří dolů, kladný dopředu.
const swing = (x, y, len, deg) => [
  x + len * Math.sin((deg * Math.PI) / 180),
  y + len * Math.cos((deg * Math.PI) / 180),
];
// Noha: stehno, lýtko a bota. Vzdálenější noha je tmavší.
function leg(v, x, y, a, b, o = {}) {
  const k = swing(x, y, 1.75, a),
    f = swing(...k, 1.75, b),
    t = (b * Math.PI) / 180 / 1.6,
    d = o.far ? -0.28 : 0;
  return [
    bar(shade(o.bare ? v.skin : v.pants || NAVY, d), 0.62, ...k, ...f),
    bar(shade(v.pants || NAVY, d), 0.82, x, y, ...(o.bare ? swing(x, y, 1.2, a) : k)),
    bar(shade(o.shoe || BOOT, d), 0.58, f[0] - 0.1, f[1], f[0] + 0.95 * Math.cos(t), f[1] - 0.95 * Math.sin(t)),
  ];
}
function arm(v, x, y, a, b, far) {
  const e = swing(x, y, 1.35, a),
    h = swing(...e, 1.35, b),
    d = far ? -0.28 : 0;
  return [bar(shade(v.skin, d), 0.46, ...e, ...h), bar(shade(v.shirt, d), 0.6, x, y, ...swing(x, y, 1, a))];
}
// Alkohol panáčka zestaří: 1 prošedivělé vlasy, 2 bílé vlasy a drdol, 3 stařena v šátku, ohnutá a o holi.
const ageOf = (alk) => (alk <= 0 ? 0 : alk < 150 ? 1 : alk < 350 ? 2 : 3);
// Hlava se středem v x, y. Vlasy vlají podle snímku.
function headOf(v, age, x, y, wave) {
  const hair = ['', '#a9a29c', '#eef0f3', '#eef0f3'][age] || v.hair,
    man = set?.s === 'm',
    cut = age > 1 && !man ? 'bun' : v.cut,
    w = wave * 0.35,
    back = {
      tail: [
        bar(hair, 0.62, x - 1.6, y - 0.1, x - 2.7, y + 0.5 - w),
        bar(hair, 0.45, x - 2.7, y + 0.5 - w, x - 3.1, y + 1.7 - w * 2),
      ],
      long: [bar(hair, 0.95, x - 1.1, y, x - 1.5 - w * 0.5, y + 2.3)],
      curly: [
        oval(hair, x - 1.5, y - 0.2, 1.3),
        oval(hair, x - 1.3, y + 1.1, 1),
        oval(hair, x - 0.4, y - 1.5, 1.3),
        oval(hair, x + 0.9, y - 1.6, 1),
      ],
      braids: [
        bar(hair, 0.62, x - 1.5, y + 0.6, x - 2.3, y + 1.7 - w),
        bar(hair, 0.5, x - 2.3, y + 1.7 - w, x - 2.6, y + 3.1 - w * 2),
        flat(box(v.skirt || v.shirt, x - 3, y + 2.9 - w * 2, 0.9, 0.5)),
      ],
      bob: [bar(hair, 1.05, x - 1, y - 0.2, x - 1.2, y + 1.2)],
      bun: [age > 1 ? oval(hair, x - 2, y - 1.1, 0.95) : oval(hair, x - 1.6, y - 2.1, 1.15)],
      short: [],
    }[cut],
    top =
      age === 3 && !man
        ? [
            bar(SCARF, 0.95, x - 1, y - 1.1, x + 0.7, y - 1.4),
            bar(SCARF, 0.85, x - 1.3, y - 0.8, x - 1.1, y + 1.2),
            bar(SCARF, 0.4, x - 1, y + 1.8, x + 0.6, y + 1.9),
            flat(box(hair, x + 0.5, y - 0.9, 1.1, 0.4)),
          ]
        : v.cap && age < 2
          ? [
              bar(hair, 0.62, x - 1.35, y - 0.4, x - 1.2, y + 0.6),
              bar(v.cap, 1, x - 0.7, y - 1.05, x + 0.6, y - 1.15),
              box(v.cap, x - 1.7, y - 1.1, 3.4, 0.7),
              bar(shade(v.cap, -0.15), 0.33, x + 1.3, y - 0.62, x + 2.5, y - 0.55),
            ]
          : [
              bar(hair, 0.85, x - 0.9, y - 1.15, x + 0.7, y - 1.3),
              bar(hair, 0.65, x - 1.35, y - 0.8, x - 1.25, y + (cut === 'long' || cut === 'bob' ? 1 : 0.4)),
              oval(hair, x + 1.1, y - 0.95, 0.6, 0.5),
              ...(v.band && age < 2 ? [flat(box(v.band, x - 1.9, y - 1.1, 3.6, 0.5))] : []),
            ];
  return [
    ...(age === 3 && !man ? [] : back),
    oval(v.skin, x, y, 1.85, 1.8),
    oval(v.skin, x + 1.75, y + 0.35, 0.4, 0.35),
    ...(v.beard
      ? [bar(hair, 0.55, x - 0.9, y + 1, x + 0.2, y + 1.6), bar(hair, 0.5, x + 0.2, y + 1.6, x + 1.2, y + 1.5)]
      : []),
    ...top,
    flat(box(LINE, x + 0.75, y - 0.25, 0.5, age === 3 ? 0.35 : 0.68)),
    flat(box(v.girl && age < 3 ? '#e8807c' : shade(v.skin, -0.12), x + 0.2, y + 0.75, 0.6, 0.34)),
    flat(box('#b5524e', x + 0.95, y + 0.95, 0.65, 0.34)),
    ...(age > 1 ? [flat(box(shade(v.skin, -0.22), x + 0.25, y + 0.2, 0.35, 0.34))] : []),
  ];
}
const torsoOf = (v, x1, y1, x2, y2) => [bar(v.shirt, 1.55, x1, y1, x2, y2)];
// Sukně přes stehna, na kole ji nahrazují kraťasy.
const skirtOf = (v) =>
  v.skirt ? [box(v.skirt, 1.6, 7.1, 2.9, 0.7), box(v.skirt, 1.2, 7.8, 3.7, 0.7), box(v.skirt, 0.9, 8.5, 4.3, 0.6)] : [];
const packOf = (v, x, y) => [
  bar(v.pack, 1.2, x, y - 0.9, x, y + 1),
  bar(shade(v.pack, -0.12), 0.75, x - 0.45, y + 1, x - 0.1, y + 1),
  bar('#ff8f6b', 0.5, x - 0.7, y - 2, x + 0.8, y - 2),
];
const cane = (v, x) => [bar(WOOD, 0.34, x + 0.5, 6.6, x + 0.9, 11.8), bar(WOOD, 0.34, x - 0.3, 6.5, x + 0.5, 6.5)];
const WALK = [
    [30, 4, -24, -34],
    [6, -4, 16, -50],
    [-24, -34, 30, 4],
    [16, -50, 6, -4],
  ],
  RUN = [
    [55, 12, -36, -92],
    [18, -6, -6, -96],
    [-36, -92, 55, 12],
    [-6, -96, 18, -6],
  ];
const BIKE_LEN = 1.95;
// Koleno z polohy kyčle a šlapky.
function knee(h, f) {
  const dx = f[0] - h[0],
    dy = f[1] - h[1],
    d = Math.hypot(dx, dy),
    k = Math.sqrt(Math.max(0, BIKE_LEN ** 2 - (d * d) / 4)) / d;
  return [h[0] + dx / 2 + dy * k, h[1] + dy / 2 - dx * k];
}
function bike(v, age, i) {
  const hip = [1.5, 6],
    bb = [2.7, 9.2],
    head = [6.1, age === 3 ? 1.6 : 0.9],
    tube = '#ff6b81',
    wheel = (x) => [
      ring('#33475f', x, 9, 3, 0.75),
      flat(ring('#dfe8f0', x, 9, 2.3, 0.34)),
      ...[0, 60, 120].map((g) =>
        flat(bar('#9fb2c4', 0.12, ...swing(x, 9, 2.1, g + i * 15), ...swing(x, 9, 2.1, g + i * 15 + 180))),
      ),
      flat(oval('#dfe8f0', x, 9, 0.42)),
    ],
    pedal = (g, far) => {
      const f = swing(...bb, 0.95, g),
        k = knee(hip, f),
        d = far ? -0.28 : 0;
      return [
        bar(shade(v.skin, d), 0.55, ...k, ...f),
        bar(shade(v.pants || NAVY, d), 0.78, ...hip, ...k),
        bar(shade('#19cfa9', d), 0.45, f[0] - 0.3, f[1] + 0.15, f[0] + 0.8, f[1] + 0.05),
      ];
    },
    a = 90 - i * 90;
  return [
    ...wheel(-3),
    ...wheel(8.6),
    ...pedal(a + 180, true),
    bar(tube, 0.32, -3, 9, 1.4, 6.9),
    bar(tube, 0.32, -3, 9, ...bb),
    bar(tube, 0.34, ...bb, 1.2, 6.3),
    bar(tube, 0.34, 1.4, 6.9, 6.7, 6.3),
    bar(tube, 0.34, ...bb, 6.8, 6.6),
    bar(tube, 0.32, 6.5, 5.6, 8.6, 9),
    flat(ring('#dfe8f0', ...bb, 0.75, 0.34)),
    bar('#33475f', 0.32, 6.5, 5.5, 7.8, 5.3),
    bar('#33475f', 0.4, 0.3, 6.1, 2, 6.1),
    ...pedal(a),
    ...torsoOf(v, 2, 4.9, 3.9, 3.7),
    ...headOf(v, age, ...head, i % 2),
    bar(v.skin, 0.44, 5.2, 4.7, 7.2, 5.1),
    bar(v.shirt, 0.6, 4.3, 3.7, 5.2, 4.7),
  ];
}
// Konec trasy, když je celý den jen z alkoholu: rakev a smrtka s kosou. Zem je ve 12. řádku, střed v nule.
const coffin = (c, x, y, h, w) => ({
  c,
  b: [x - w, y, x + w, y + h],
  in: (a, b) => {
    const t = (b - y) / h;
    return Math.abs(a - x) <= w * (t < 0.28 ? 0.55 + (0.45 * t) / 0.28 : 1 - (0.42 * (t - 0.28)) / 0.72);
  },
});
const theEnd = (size, q) => {
  const robe = '#4a4468',
    bone = '#eef2f4';
  return pixels(
    [
      coffin('#5f3d26', -4.2, 0.6, 11.4, 3.1),
      flat(coffin('#8a5a36', -4.2, 1.3, 10, 2.45)),
      flat(box('#ffd95a', -4.5, 3, 0.6, 5)),
      flat(box('#ffd95a', -5.6, 4.4, 2.8, 0.6)),
      bar('#8a6a45', 0.24, 7.2, 12, 6.2, -1.4),
      bar('#cfdbe4', 0.38, 6.3, -1.4, 3.6, -1.7),
      bar('#cfdbe4', 0.3, 3.6, -1.7, 1.4, -0.7),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => box(robe, 1.9 - i * 0.16, 4 + i, 3.6 + i * 0.32, 1)),
      oval(robe, 3.6, 2.6, 2.2, 2.5),
      flat(oval('#17142a', 3.5, 2.9, 1.5, 1.8)),
      flat(oval(bone, 3.5, 2.7, 1.15, 1.15)),
      flat(box(bone, 2.9, 3.4, 1.2, 0.9)),
      flat(box('#17142a', 2.8, 2.4, 0.5, 0.6)),
      flat(box('#17142a', 3.8, 2.4, 0.5, 0.6)),
      bar(shade(robe, -0.12), 0.7, 4.8, 5.2, 6.2, 6.2),
      flat(bar(bone, 0.36, 6.3, 6.3, 6.8, 6.2)),
    ],
    size,
    q,
  );
};
// Pózy: stand, cheer, walk, run, bike. Vrátí snímky, které se střídají v CSS, bez animací zůstane první.
function person(av, age, pose, size, q = 2) {
  const v = AVATARS[av] || AVATARS[0],
    bent = age === 3,
    hx = bent ? 5 : 3.3,
    hy = bent ? 3.2 : 2.1,
    trunk = bent ? torsoOf(v, 4, 5.4, 2.9, 6.7) : [...skirtOf(v), ...torsoOf(v, 3, 5.4, 3, 6.4)],
    strap = bent ? [] : [flat(bar(shade(v.pack, -0.25), 0.24, 2.5, 4.3, 2.3, 7))],
    pack = packOf(v, bent ? 1.3 : 0.7, bent ? 5.2 : 6);
  const frame = (i) => {
    const wave = i % 2;
    if (pose === 'bike') return bike(v, age, i);
    if (pose === 'walk') {
      const [a, b, c, d] = WALK[i];
      return [
        ...(bent ? [] : [flat(bar(POLE, 0.2, 6.6 + wave * 0.5, 5, 6.2 + wave * 0.9, 11.9))]),
        ...leg(v, 3, 8, c, d, { far: true }),
        ...leg(v, 3, 8, a, b),
        ...pack,
        ...trunk,
        ...strap,
        ...headOf(v, age, hx, hy, wave),
        ...(bent ? cane(v, 7) : []),
        ...arm(v, bent ? 4.2 : 3.2, 5, 40, 95),
      ];
    }
    if (pose === 'run') {
      const [a, b, c, d] = RUN[i],
        n = i < 2 ? 1 : -1,
        up = wave ? 0 : -0.3,
        sw = (s) => (wave ? 15 : 45) * s * n;
      return [
        ...arm(v, 3.2, 5 + up, sw(1), sw(1) + 85, true),
        ...leg(v, 3, 8 + up, c, d, { far: true, bare: true, shoe: '#19cfa9' }),
        ...leg(v, 3, 8 + up, a, b, { bare: true, shoe: '#19cfa9' }),
        ...trunk,
        ...(bent ? [] : [flat(box('#fffdf3', 2.3, 5.3, 1.7, 1.4)), flat(box(NAVY, 2.7, 5.7, 0.9, 0.35))]),
        ...headOf(v, age, hx, hy + up, wave),
        ...(bent ? [...cane(v, 7), ...arm(v, 4.2, 5, 40, 95)] : arm(v, 3.1, 5 + up, sw(-1), sw(-1) + 85)),
      ];
    }
    const cheer = pose === 'cheer';
    return [
      ...(cheer && !bent ? [...arm(v, 1.9, 4.9, 235, 188), ...arm(v, 4.3, 4.9, 125, 172)] : []),
      ...leg(v, 2.3, 8, cheer ? -14 : -4, cheer ? -6 : 0),
      ...leg(v, 3.8, 8, cheer ? 14 : 4, cheer ? 6 : 0),
      ...(cheer ? [] : pack),
      ...trunk,
      ...(cheer ? [] : strap),
      ...headOf(v, age, hx, hy, 0),
      ...(bent ? [...cane(v, 7), ...arm(v, 4.2, 5, 40, 95)] : cheer ? [] : arm(v, 3.4, 5, 12, 35)),
    ];
  };
  if (pose === 'stand' || pose === 'cheer') return pixels(frame(0), size, q);
  return [0, 1, 2, 3].map((i) => `<g class="fr fr${i}">${pixels(frame(i), size, q)}</g>`).join('');
}
