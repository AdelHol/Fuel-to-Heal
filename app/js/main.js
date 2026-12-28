const TABS = ['dnes', 'jidlo', 'trenink', 'telo', 'kalendar', 'vyvoj', 'motivace'],
  OLD = { cyklus: 'telo', prehled: 'vyvoj' };
function status() {
  const t = target(day),
    e = eaten(day),
    gap = t ? Math.max(0, t.kcal - e.kcal) : 0;
  return { t, gap, pct: t ? Math.min(1, e.kcal / t.kcal) : 0, goal: !!t && gap < 50 };
}
function drawFrame() {
  const isNow = day === now(),
    name = dt(day).toLocaleDateString(
      loc(),
      matchMedia('(max-width: 600px)').matches
        ? { weekday: 'short', day: 'numeric', month: 'short' }
        : { weekday: 'long', day: 'numeric', month: 'long' },
    ),
    { t, gap, goal } = status();
  for (const x of TABS) $(x).hidden = x !== tab;
  document.querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === tab));
  $('title').textContent =
    tab === 'motivace'
      ? 'Motivace'
      : tab === 'vyvoj'
        ? 'Vývoj'
        : tab === 'kalendar'
          ? 'Kalendář'
          : isNow
            ? 'Dnes, ' + name
            : name[0].toUpperCase() + name.slice(1);
  $('daynav').hidden = ['vyvoj', 'kalendar', 'motivace'].includes(tab);
  document.body.classList.toggle('istoday', isNow);
  $('next').disabled = day >= shift(now(), 1);
  $('first').hidden = !!set || !setKnown;
  $('dash').hidden = !set && setKnown;
  $('left').textContent = !t
    ? ''
    : goal
      ? t.exAll > t.ex + 1
        ? 'Cíl dne je splněný.'
        : 'Celý výdej je pokrytý.'
      : (day >= now() ? 'Ještě chybí ' : 'Chybělo ') + nf(gap) + ' kcal.';
}
function draw() {
  if (handLog) splitHand();
  drawFrame();
  drawHero();
  drawToday();
  drawTraining();
  drawFuel();
  fillSet();
  drawBody();
  drawInbody();
  drawCalendar();
  drawTrend();
}
function show(x) {
  simOff();
  tab = x;
  try {
    location.hash = x;
  } catch (e) {}
  draw();
  scrollTo({ top: 0 });
}
const route = () => {
  const h = location.hash.slice(1),
    x = OLD[h] || h;
  if (h === 'cyklus') btab = 'cycle';
  tab = TABS.includes(x) ? x : 'dnes';
  draw();
};
addEventListener('hashchange', route);
// Redrawing must not overwrite a half-filled form with saved data.
let setDirty = false;
function fillSet() {
  if (set && !setDirty) for (const k of ['w', 'h', 'a', 's', 'bf', 'n', 'b', 'r']) $('s_' + k).value = set[k] || '';
  if (set && !setDirty) $('s_ak').value = actShare() === 1 ? '1' : '0.8';
}
function openSet() {
  btab = 'hand';
  show('telo');
  $('s_msg').previousElementSibling.scrollIntoView({ block: 'start' });
}
// Colours are saved with the rest of the look, so they match on all devices.
function drawThemes() {
  $('themes').innerHTML = Object.entries(THEMES)
    .map(
      ([k, l]) =>
        `<button data-th="${k}" aria-pressed="${k === theme}"><i class="sw-${k}" aria-hidden="true"></i>${l}</button>`,
    )
    .join('');
  document.querySelectorAll('[data-md]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.md === mode));
}
// On phones the header buttons are in the menu.
$('menu').onclick = () => {
  $('menulang').textContent = lang === 'en' ? 'Čeština' : 'English';
  $('menud').showModal();
};
$('menud').addEventListener('click', (ev) => {
  const id = ev.target.closest('[data-open]')?.dataset.open;
  if (!id) return;
  $('menud').close();
  $(id).click();
});
$('opentheme').onclick = () => {
  drawThemes();
  $('themed').showModal();
};
$('themed').addEventListener('click', async (ev) => {
  const { th, md } = ev.target.closest('button')?.dataset || {};
  if (!th && !md) return;
  setTheme(th, md);
  drawThemes();
  if (db) await put('settings', 'look', { av: 0, sc: null, ...look, theme, mode });
});
$('lang').onclick = async () => {
  if (!setLang(lang === 'en' ? 'cs' : 'en')) return;
  redraw();
  if (db) await put('settings', 'look', { av: 0, sc: null, ...look, lang });
};
// After a language change, also redraw what is normally drawn once.
function redraw() {
  scene = -1;
  drawGarmin();
  draw();
}
$('openlinks').onclick = $('glink').onclick = () => $('links').showModal();
$('openset').onclick = $('firstset').onclick = openSet;
$('setf').oninput = () => (setDirty = true);
$('setf').onsubmit = async (ev) => {
  ev.preventDefault();
  const v = { s: $('s_s').value };
  for (const k of ['w', 'h', 'a', 'bf', 'n', 'b', 'r']) v[k] = num($('s_' + k).value);
  v.ak = num($('s_ak').value);
  const from = bodies.filter((x) => x.bmr && num(x.bmr) === v.r).sort((x, y) => (x.date < y.date ? 1 : -1))[0];
  v.rd = v.r ? from?.date || (v.r === set?.r && set.rd) || '' : '';
  if (!(await put('settings', 'main', v))) return;
  setDirty = false;
  $('s_msg').textContent = 'Uloženo. Denní cíl je přepočítaný.';
};
$('prev').onclick = () => {
  day = shift(day, -1);
  go();
};
$('next').onclick = () => {
  day = shift(day, 1);
  go();
};
$('today').onclick = () => {
  day = now();
  go();
};
const go = () => {
  loadSince(day);
  simOff();
  $('advice').textContent = '';
  $('pain').value = '';
  $('where').value = '';
  draw();
};
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  const D = b.dataset;
  if (D.t) {
    b.closest('dialog')?.close();
    show(D.t);
  }
  if (D.n) {
    nt = +D.n;
    draw();
  }
  if (D.cd) {
    const x = cyc.find((c) => c.date === D.cd);
    if (x && (await del('cycle', D.cd)))
      toast('Smazáno.', () => put('cycle', x.date, { date: x.date, end: x.end || null }));
  }
  if (D.b) {
    btab = D.b;
    draw();
  }
  if (D.ib) {
    const x = bodies.find((m) => m.date === D.ib);
    if (x && (await del('body', D.ib))) toast('Smazáno.', () => put('body', x.date, x));
  }
  if ('x' in D) b.closest('dialog').close();
  if (D.e) openEd(meals.find((m) => m.id === D.e));
  if (D.d) {
    const m = meals.find((x) => x.id === D.d);
    if (m && (await del('meals', m.id))) toast('Smazáno.', () => put('meals', m.id, strip(m)));
  }
  if (D.h) choose(hits[D.h]);
  if (D.nc) openNew(D.nc);
  if (D.sa || D.sx) setClick(b);
  if ('ss' in D) nameSet(D.ss);
  if (D.tr) {
    span = +D.tr;
    loadSince(shift(now(), -span));
    drawTrend();
  }
  if (D.mon) {
    calMon = D.mon;
    calSel = D.mon === now().slice(0, 7) ? now() : D.mon + '-01';
    loadSince(calMon + '-01');
    show('kalendar');
    draw();
  }
  if (D.hs) {
    hist = D.hs;
    $('q').value = '';
    drawRecent();
  }
  if (D.q) {
    b.disabled = true;
    await addMeals([F[D.q]], 'db', day);
    b.disabled = false;
  }
  if (D.pd) {
    const x = (handLog || plans).find((v) => v.id === D.pd);
    if (x && (await del('plans', x.id))) toast('Smazáno.', () => put('plans', x.id, strip(x)));
  }
  if (D.day) {
    day = D.day;
    go();
    show('dnes');
  }
});
route();
basicP.then(draw);
