const TABS = ['dnes', 'jidlo', 'trenink', 'telo', 'vyvoj'],
  OLD = { cyklus: 'telo', prehled: 'vyvoj' };
function status() {
  const t = target(day),
    e = eaten(day),
    gap = t ? Math.max(0, t.kcal - e.kcal) : 0;
  return { t, gap, pct: t ? Math.min(1, e.kcal / t.kcal) : 0, goal: !!t && gap < 50 };
}
function drawFrame() {
  const isNow = day === now(),
    name = dt(day).toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' }),
    { t, gap, goal } = status();
  for (const x of TABS) $(x).hidden = x !== tab;
  document.querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === tab));
  $('title').textContent = tab === 'vyvoj' ? 'Vývoj' : isNow ? 'Dnes, ' + name : name[0].toUpperCase() + name.slice(1);
  $('daynav').hidden = tab === 'vyvoj';
  $('next').disabled = day >= shift(now(), 1);
  $('first').hidden = !!set || !setKnown;
  $('dash').hidden = !set && setKnown;
  $('left').textContent = !t
    ? ''
    : goal
      ? 'Celý výdej je pokrytý.'
      : (isNow ? 'Ještě chybí ' : 'Chybělo ') + nf(gap) + ' kcal.';
}
function draw() {
  drawFrame();
  drawHero();
  drawToday();
  drawTraining();
  drawBody();
  drawInbody();
  drawTrend();
}
function show(x) {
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
  tab = TABS.includes(x) ? x : 'dnes';
  draw();
};
addEventListener('hashchange', route);
function openSet() {
  if (set) for (const k of ['w', 'h', 'a', 's', 'bf', 'n', 'b']) $('s_' + k).value = set[k] || '';
  ibReset();
  ibMode(set ? 'hand' : 'file');
  $('setd').showModal();
}
$('openlinks').onclick = () => $('links').showModal();
$('openset').onclick = $('firstset').onclick = openSet;
$('setf').onsubmit = async (ev) => {
  ev.preventDefault();
  const v = { s: $('s_s').value };
  for (const k of ['w', 'h', 'a', 'bf', 'n', 'b']) v[k] = num($('s_' + k).value);
  const m = ibRead(v);
  if (m === false) return;
  if ((await put('settings', 'main', v)) && (!m || (await put('body', m.date, m)))) $('setd').close();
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
  if (D.im) ibMode(D.im);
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
  if (D.g) {
    $('p_g').value = D.g;
    pSum();
  }
  if (D.q) {
    b.disabled = true;
    await addMeals([F[D.q]], 'db', day);
    b.disabled = false;
  }
  if (D.pd) del('plans', D.pd);
  if (D.day) {
    day = D.day;
    go();
    show('dnes');
  }
});
route();
basicP.then(draw);
