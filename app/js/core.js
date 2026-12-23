const $ = (i) => document.getElementById(i),
  esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const nf = (n) => Math.round(n).toLocaleString(loc()),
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
  ['fe', 'zn', 'd', 'b12'].includes(k) ? v.toLocaleString(loc(), { maximumFractionDigits: 1 }) : nf(v);
let day = key(new Date()),
  set = null,
  setKnown = false,
  meals = [],
  plans = [],
  pains = [],
  acts = [],
  handLog = null,
  gActs = [],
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
  dm = (k) => dt(k).toLocaleDateString(loc(), { day: 'numeric', month: 'numeric', year: '2-digit' });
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
// Načte obrázek ze souboru. Když ho jeden způsob neotevře, zkusí druhý.
const picture = (f) =>
  createImageBitmap(f).catch(
    () =>
      new Promise((ok, no) => {
        const u = URL.createObjectURL(f),
          i = new Image();
        i.onload = () => (URL.revokeObjectURL(u), ok(i));
        i.onerror = () => (URL.revokeObjectURL(u), no({ code: 'image_rejected' }));
        i.src = u;
      }),
  );
const crop = (i, y, h, max) => {
  const s = Math.min(1, max / Math.max(i.width, h)),
    c = document.createElement('canvas');
  c.width = Math.round(i.width * s);
  c.height = Math.round(h * s);
  c.getContext('2d').drawImage(i, 0, y, i.width, h, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no({ code: 'image_rejected' })), 'image/jpeg', 0.88));
};
const small = async (f) => {
  const i = await picture(f);
  return crop(i, 0, i.height, 2000);
};
// List na výšku rozdělí na dvě překrývající se půlky, aby drobná čísla zůstala po zmenšení čitelná.
const halves = async (f) => {
  const i = await picture(f);
  if (i.height < i.width * 1.2 || i.height < 1200) return [await crop(i, 0, i.height, 2000)];
  const h = Math.round(i.height * 0.55);
  return [await crop(i, 0, h, 1600), await crop(i, i.height - h, h, 1600)];
};
// Srozumitelný důvod, proč Claude obrázek nebo text nepřečetl.
const WHY = {
  claude_login:
    'Claude na tomto počítači není přihlášený. Otevři Terminál, spusť claude auth login, přihlas se a nahraj soubor znovu.',
  claude_missing: 'V tomto počítači není Claude Code, bez něj soubory přečíst nejde.',
  not_granted: 'Aplikace nemá povolené použít Claude. Obnov stránku a při dotazu klepni na Povolit.',
  sampling_disabled: 'Claude teď není pro tvůj účet dostupný.',
  images_unavailable: 'V tomhle okně nejde poslat obrázek. Otevři aplikaci v prohlížeči na claude.ai.',
  image_rejected:
    'Obrázek se nepodařilo otevřít. Může to být fotka z iPhonu ve formátu HEIC, i když se jmenuje .jpg. Otevři ji a udělej snímek obrazovky, nebo ji v Náhledu vyexportuj jako JPEG.',
  rate_limited: 'Teď je moc požadavků nebo máš vyčerpaný limit Claude. Zkus to později.',
  session_expired: 'Přihlášení vypršelo. Obnov stránku a přihlas se.',
};
const why = (e, or) => (Object.hasOwn(WHY, e?.code) ? WHY[e.code] : or + (e?.code ? ` (kód ${e.code})` : ''));
