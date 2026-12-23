// Panáček z čtverečků: původní lezec s čepicí a batohem, k tomu pózy pro běh a kolo, avataři a stárnutí.
const AVATARS = [
  { name: 'Původní', cap: '#ff6b81', shirt: '#ffd95a', pack: '#19cfa9', skin: '#f2c9a4' },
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
  { name: 'Tmavé kudrny', shirt: '#19cfa9', pack: '#ff6b81', skin: '#a8714a', hair: '#2f211c', cut: 'curly' },
  { name: 'Krátké vlasy', shirt: '#b88be6', pack: '#ffd95a', skin: '#e0ac7e', hair: '#4a2f22', cut: 'short' },
];
const NAVY = '#13233f',
  SHOE = '#4a2f22',
  POLE = '#f4f9fc',
  SCARF = '#8e5bb5';
const rects = (l, s) =>
  l
    .map(([x, y, w, h, c]) => `<rect x="${x * s}" y="${y * s}" width="${w * s}" height="${h * s}" fill="${c}"/>`)
    .join('');
const px = (...r) => rects([r], 4);
// Alkohol panáčka zestaří: 1 prošedivělé vlasy, 2 bílé vlasy a drdol, 3 stařena v šátku, ohnutá a o holi.
const ageOf = (alk) => (alk <= 0 ? 0 : alk < 150 ? 1 : alk < 350 ? 2 : 3);
function headOf(v, age, x, y) {
  const at = (l) => l.map(([a, b, ...r]) => [a + x, b + y, ...r]),
    top = (c) => [
      [2, 0, 3, 1, c],
      [1, 1, 4, 1, c],
    ],
    hair = age === 1 ? '#a9a29c' : v.hair,
    face = [[2, 2, 3, 2, v.skin]];
  if (age === 3)
    return at([
      ...top(SCARF),
      [1, 2, 1, 3, SCARF],
      [0, 3, 1, 1, SCARF],
      ...face,
      [2, 1.5, 2.5, 0.5, '#eef0f3'],
      [2, 4, 2, 0.5, SCARF],
    ]);
  if (age === 2) return at([...top('#eef0f3'), [1, 2, 1, 1, '#eef0f3'], [-0.5, 0.5, 1.5, 1.5, '#eef0f3'], ...face]);
  const cuts = {
    tail: [
      [1, 2, 1, 1, hair],
      [0, 2, 1, 1, hair],
      [-1, 3, 1, 2, hair],
    ],
    long: [
      [0.5, 1, 1.5, 4, hair],
      [4, 1, 1, 0.5, hair],
    ],
    curly: [
      [0, 0, 2, 3, hair],
      [1, -0.5, 4, 1, hair],
      [4.5, 0, 1, 1.5, hair],
    ],
    short: [[1, 2, 1, 1, hair]],
  };
  return at([
    ...top(v.cap || hair),
    ...(v.cap ? [[5, 1, 1, 1, v.cap]] : []),
    ...face,
    ...(v.cut ? cuts[v.cut] : age ? [[0, 2, 2, 2.5, hair]] : []),
  ]);
}
const LEGS_STAND = [
  [1, 8, 2, 3, NAVY],
  [4, 8, 1.5, 3, NAVY],
  [1, 11, 2, 1, SHOE],
  [4, 11, 2, 1, SHOE],
];
// Nohy při chůzi do kopce: střídavě se zvedá levá a pravá.
const LEGS_WALK = [
  LEGS_STAND,
  [
    [1, 8, 2, 2, NAVY],
    [4, 8, 1.5, 3, NAVY],
    [1.5, 10, 2, 1, SHOE],
    [4, 11, 2, 1, SHOE],
  ],
  LEGS_STAND,
  [
    [1, 8, 2, 3, NAVY],
    [4, 8, 2, 2, NAVY],
    [1, 11, 2, 1, SHOE],
    [4.5, 10, 2, 1, SHOE],
  ],
];
const run = (skin) => {
  const wide = [
      [3, 8, 3, 1.5, NAVY],
      [5, 9, 1, 2, skin],
      [5, 11, 2, 1, SHOE],
      [0, 8, 2, 1.5, NAVY],
      [-2, 9, 2.5, 1, skin],
      [-3, 8, 1, 2, SHOE],
    ],
    pass = [
      [2, 8, 2, 1.5, NAVY],
      [2, 9.5, 1, 1.5, skin],
      [2, 11, 2, 1, SHOE],
      [3.5, 8, 1.5, 1.5, NAVY],
      [0.5, 9.5, 3.5, 0.8, skin],
      [-0.5, 9, 1, 2, SHOE],
    ];
  return [wide, pass, wide, pass];
};
const armsRun = (skin) => {
  const a = [
      [5, 5, 2, 1, skin],
      [6.5, 4, 1, 1, skin],
      [-1, 5, 2, 1, skin],
      [-1, 6, 1, 1, skin],
    ],
    b = [
      [3, 5.5, 2, 1, skin],
      [5, 5, 1, 1, skin],
    ];
  return [a, b, a, b];
};
const ring = (x, y) => [
  [x - 1.5, y - 3, 3, 1, POLE],
  [x - 1.5, y + 2, 3, 1, POLE],
  [x - 3, y - 1.5, 1, 3, POLE],
  [x + 2, y - 1.5, 1, 3, POLE],
  [x - 2.5, y - 2.5, 1, 1, POLE],
  [x + 1.5, y - 2.5, 1, 1, POLE],
  [x - 2.5, y + 1.5, 1, 1, POLE],
  [x + 1.5, y + 1.5, 1, 1, POLE],
  [x - 0.5, y - 0.5, 1, 1, POLE],
];
const PEDAL = (skin) => [
  [
    [1.5, 6, 2, 2, NAVY],
    [2, 8, 1.5, 2.3, skin],
    [2, 10.3, 2, 0.8, SHOE],
  ],
  [
    [1.5, 6, 3, 1.5, NAVY],
    [3.7, 7.3, 1.3, 1.5, skin],
    [3.7, 8.8, 2, 0.8, SHOE],
  ],
  [
    [1.5, 6, 3.2, 1.3, NAVY],
    [3.4, 7, 1.3, 0.9, skin],
    [2.5, 7.8, 2, 0.8, SHOE],
  ],
  [
    [1.5, 6, 2.5, 1.6, NAVY],
    [2, 7.6, 1.4, 1.2, skin],
    [1, 8.8, 2, 0.8, SHOE],
  ],
];
const FRAME = (s) =>
  `<path d="M${-3 * s} ${9 * s}L${1 * s} ${6.4 * s}H${7 * s}L${2.7 * s} ${9.4 * s}zM${2.7 * s} ${9.4 * s}L${1 * s} ${5.6 * s}M${9 * s} ${9 * s}L${6.6 * s} ${5 * s}H${8 * s}" fill="none" stroke="#ff6b81" stroke-width="${0.7 * s}"/>`;
// Póza: stand, cheer, walk, run, bike. Vrátí snímky, které se střídají v CSS, bez animací zůstane první.
function person(av, age, pose, size) {
  const v = AVATARS[av] || AVATARS[0],
    bent = age === 3,
    // Ohnutá záda: hlava dopředu a níž, horní půlka trupu dopředu.
    trunk = bent
      ? [
          [2, 5, 4, 2, v.shirt],
          [1, 6, 4, 2, v.shirt],
        ]
      : [[1, 4, 4, 4, v.shirt]],
    pack = [[bent ? 0 : -1, 4, 2, 4, v.pack]],
    head = headOf(v, age, bent ? 2 : 0, bent ? 1 : 0),
    cane = [
      [7, 6, 0.8, 6, '#a06a3f'],
      [6.2, 6, 1.6, 0.8, '#a06a3f'],
      [5, 6, 2, 1, v.skin],
    ],
    arm = [[5, 5, 2, 1, v.skin]];
  const frame = (i) => {
    if (pose === 'bike') {
      return (
        rects([...ring(-3, 9), ...ring(9, 9)], size) +
        FRAME(size) +
        rects(
          [
            [0, 5.4, 2.4, 0.7, NAVY],
            [0.5, 3.2, 3, 3, v.shirt],
            [2.5, 2.2, 3, 3, v.shirt],
            ...headOf(v, age, 3, -2 + (bent ? 0.6 : 0)),
            [5.2, 3.2, 1.6, 1, v.skin],
            [6.3, 4, 1.5, 1, v.skin],
            ...PEDAL(v.skin)[i],
          ],
          size,
        )
      );
    }
    if (pose === 'run')
      return rects(
        [
          ...run(v.skin)[i],
          ...trunk,
          ...(bent ? [] : [[2, 5, 2, 2, '#fff']]),
          ...head,
          ...(bent ? cane : armsRun(v.skin)[i]),
        ],
        size,
      );
    if (pose === 'cheer')
      return rects(
        [
          ...trunk,
          ...head,
          ...LEGS_STAND,
          ...(bent
            ? cane
            : [
                [0, 1, 1, 4, v.skin],
                [6, 1, 1, 4, v.skin],
                [5, 4, 1, 1, v.skin],
              ]),
        ],
        size,
      );
    return rects(
      [
        ...trunk,
        ...head,
        ...pack,
        ...(pose === 'walk' ? LEGS_WALK[i] : LEGS_STAND),
        ...(bent ? cane : [...arm, ...(pose === 'walk' ? [[7, 3, 0.5, 9, POLE]] : [])]),
      ],
      size,
    );
  };
  if (pose === 'stand' || pose === 'cheer') return frame(0);
  return [0, 1, 2, 3].map((i) => `<g class="fr fr${i}">${frame(i)}</g>`).join('');
}
