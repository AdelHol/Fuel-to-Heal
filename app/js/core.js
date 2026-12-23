const $ = (i) => document.getElementById(i),
  esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const nf = (n) => Math.round(n).toLocaleString('cs-CZ'),
  num = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return isFinite(n) && n >= 0 ? n : 0;
  };
const key = (d) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const shift = (k, n) => {
    const [y, m, d] = k.split('-').map(Number);
    return key(new Date(y, m - 1, d + n));
  },
  dt = (k) => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
const T = {
  ride: ['Kolo', 8],
  run: ['Běh', 9.5],
  ski: ['Běžky', 9],
  swim: ['Plavání', 7],
  strength: ['Posilování', 4],
  climb: ['Lezení', 5],
  yoga: ['Jóga', 2.5],
  walk: ['Chůze', 3.5],
  other: ['Jiné', 5],
};
const grp = (t) =>
  /BIK|CYCL/.test(t)
    ? 'ride'
    : /RUN/.test(t)
      ? 'run'
      : /SKI/.test(t)
        ? 'ski'
        : /SWIM/.test(t)
          ? 'swim'
          : /STRENGTH/.test(t)
            ? 'strength'
            : /CLIMB|BOULDER/.test(t)
              ? 'climb'
              : /YOGA|PILATES/.test(t)
                ? 'yoga'
                : /WALK|HIK/.test(t)
                  ? 'walk'
                  : 'other';
const N = [
  ['c', 'Sacharidy', 'g'],
  ['p', 'Bílkoviny', 'g'],
  ['f', 'Tuky', 'g'],
];
const M = [
    ['ca', 'Vápník', 'mg'],
    ['fe', 'Železo', 'mg'],
    ['mg', 'Hořčík', 'mg'],
    ['zn', 'Zinek', 'mg'],
    ['d', 'Vitamin D', 'µg'],
    ['b12', 'Vitamin B12', 'µg'],
  ],
  MK = M.map((x) => x[0]);
const ef = ['kcal', 'c', 'p', 'f', ...MK];
for (const q of ['e', 'n'])
  $(q + '_more').innerHTML = M.map(
    ([k, l, u]) => `<label>${l}, ${u}<input id="${q}_${k}" type="number" min="0" step="any"></label>`,
  ).join('');
const nu = (v, k) =>
  ['fe', 'zn', 'd', 'b12'].includes(k) ? v.toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) : nf(v);
let day = key(new Date()),
  set = null,
  setKnown = false,
  meals = [],
  plans = [],
  pains = [],
  acts = [],
  well = {},
  wx = {},
  cyc = [],
  hc = false,
  look = {},
  bodies = [],
  checks = [],
  btab = 'hand',
  cyKnown = false,
  tab = 'dnes',
  nt = 0,
  db = null,
  sample = null,
  root = '',
  busy = false,
  edit = null,
  live = false;
const now = () => key(new Date()),
  uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
$('ptype').innerHTML = Object.entries(T)
  .map(([k, v]) => `<option value="${k}">${v[0]}</option>`)
  .join('');
const gapd = (a, b) => Math.round((dt(b) - dt(a)) / 864e5),
  dny = (n) => (n === 1 ? 'den' : n > 1 && n < 5 ? 'dny' : 'dní'),
  dm = (k) => dt(k).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: '2-digit' });
const isD = (v) => /^20\d\d-\d\d-\d\d$/.test(v || '') && !isNaN(dt(v)) && key(dt(v)) === v;
let tm;
function toast(m, undo) {
  $('toast').hidden = false;
  $('toast').firstElementChild.textContent = m;
  const b = $('toast').lastElementChild;
  b.hidden = !undo;
  b.onclick = () => {
    $('toast').hidden = true;
    undo();
  };
  clearTimeout(tm);
  tm = setTimeout(() => ($('toast').hidden = true), undo ? 9000 : 4000);
}
const col = (n) => root + '/lists/' + n;
async function put(c, id, v) {
  if (!db) {
    toast('Ukládání tu není dostupné. Otevři stránku přihlášená na claude.ai.');
    return false;
  }
  try {
    await db.doc(col(c) + '/' + id).set(v);
    return true;
  } catch (e) {
    toast('Nepodařilo se uložit, zkus to znovu.');
    return false;
  }
}
async function del(c, id) {
  if (!db) return false;
  try {
    await db.doc(col(c) + '/' + id).delete();
    return true;
  } catch (e) {
    toast('Nepodařilo se smazat, zkus to znovu.');
    return false;
  }
}
const nn = (v) => (v == null || v === '' ? null : num(v));
const strip = ({ id, ...v }) => v;
const small = (f) =>
  new Promise((ok, no) => {
    const u = URL.createObjectURL(f),
      i = new Image();
    i.onload = () => {
      const s = Math.min(1, 2000 / Math.max(i.width, i.height)),
        c = document.createElement('canvas');
      c.width = i.width * s;
      c.height = i.height * s;
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob((b) => (b ? ok(b) : no()), 'image/jpeg', 0.88);
    };
    i.onerror = no;
    i.src = u;
  });
