// Obrázek dne: panáček postupuje k cíli podle přijaté energie. Málo energie = tábor na startu, víc než výdej = letí.
let scene = -1;
// Lomená čára od začátku cesty po daný podíl, poslední bod je poloha panáčka.
function trailTo(share) {
  const { trail, legs, len } = SCENES[scene];
  let left = Math.min(1, share) * len;
  const out = [trail[0]];
  for (let i = 0; i < legs.length && left > 0; i++) {
    const k = Math.min(1, left / legs[i]),
      [a, b] = [trail[i], trail[i + 1]];
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    left -= legs[i];
  }
  return out;
}
// Kde panáček je. Dnešek začíná v táboře, u skončeného dne do tábora patří pokrytí pod 75 %.
function heroMode(kcal, need, isNow) {
  if (!need) return 'camp';
  if (kcal > need + 100) return 'fly';
  return kcal / need < (isNow ? 0.15 : 0.75) ? 'camp' : 'climb';
}
function paintHero({ kcal, alk, need, isNow }) {
  const mode = heroMode(kcal, need, isNow),
    sc = SCENES[scene],
    share = need ? Math.min(1, kcal / need) : 0,
    food = need ? Math.min(1, Math.max(0, kcal - alk) / need) : 0,
    line = trailTo(share),
    over = Math.min(1, (kcal - need) / (need * 0.4 || 1)),
    at = mode === 'camp' ? [452, 404] : mode === 'fly' ? [sc.fly[0], sc.fly[1] - 40 * over] : line.at(-1);
  // Úsek cesty z alkoholu je fialový: žlutá se kreslí přes něj jen tam, kam vede jídlo.
  $('h_path').innerHTML =
    (alk > 0 && share > food
      ? `<polyline points="${line}" fill="none" stroke="#b07be0" stroke-width="7" stroke-linejoin="bevel"/>`
      : '') +
    (food > 0
      ? `<polyline points="${trailTo(food)}" fill="none" stroke="#ffd95a" stroke-width="7" stroke-linejoin="bevel"/>`
      : '');
  $('h_flag').setAttribute('fill', need && need - kcal < 50 ? '#19cfa9' : '#ff6b81');
  $('h_camp').style.display = mode === 'camp' ? '' : 'none';
  // V závodě se panáček dívá, kam běží, na horu stoupá s hůlkou pořád stejně.
  const back = scene && mode === 'climb' && line.length > 1 && line.at(-1)[0] < line.at(-2)[0];
  $('h_fig').setAttribute(
    'transform',
    `translate(${at[0] - 14} ${at[1] - 48})` + (back ? ' translate(28 0) scale(-1 1)' : ''),
  );
  $('h_fig').dataset.mode = mode;
  const fig = mode === 'fly' ? WING + CLIMBER : mode === 'camp' ? CLIMBER : sc.figure(share);
  if (figure !== fig) $('h_move').innerHTML = figure = fig;
  $('h_move').setAttribute('class', (mode === 'fly' ? 'fly' : '') + (alk > 0 ? ' tipsy' : ''));
  $('h_fog').style.opacity = alk > 0 ? Math.min(0.85, 0.3 + alk / 700) : 0;
}
let figure = '',
  heroNow = null,
  heroRun = 0,
  sim = null;
// Panáček dojde na nové místo plynule, pokud si uživatelka pohyb v systému nevypnula.
function moveHero(to, jump) {
  const from = heroNow,
    run = ++heroRun;
  if (
    jump ||
    !from ||
    from.need !== to.need ||
    from.isNow !== to.isNow ||
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (from.kcal === to.kcal && from.alk === to.alk)
  )
    return paintHero((heroNow = to));
  const t0 = performance.now(),
    step = (t) => {
      if (run !== heroRun) return;
      const p = Math.min(1, Math.max(0, (t - t0) / 1100)),
        k = 1 - (1 - p) ** 3;
      heroNow = {
        ...to,
        kcal: from.kcal + (to.kcal - from.kcal) * k,
        alk: from.alk + (to.alk - from.alk) * k,
      };
      paintHero(p < 1 ? heroNow : (heroNow = to));
      if (p < 1) requestAnimationFrame(step);
    };
  requestAnimationFrame(step);
}
let heroDay = '';
function drawHero(jump) {
  const at = sim?.scene ?? sceneOf(day);
  if (scene !== at) {
    scene = at;
    figure = '';
    heroNow = null;
    $('plate').innerHTML = scenery(at);
  }
  const sc = SCENES[scene];
  const t = target(day),
    isNow = day === now(),
    need = t?.kcal || 0,
    kcal = sim ? sim.food + sim.alk : eaten(day).kcal,
    alk = sim ? sim.alk : alcohol(day),
    gap = Math.max(0, need - kcal),
    goal = !!t && gap < 50,
    mode = heroMode(kcal, need, isNow);
  const big = !t ? '…' : mode === 'fly' ? '+' + nf(kcal - need) : goal ? sc.top : nf(gap),
    sub = !t
      ? setKnown
        ? 'vyplň údaje v záložce Tělo'
        : 'načítám'
      : mode === 'fly'
        ? 'kcal nad výdejem, letíš'
        : goal
          ? 'celý výdej je pokrytý'
          : isNow || sim
            ? 'kcal ještě chybí ' + sc.to
            : 'kcal chybělo ' + sc.to;
  $('big').textContent = big;
  $('sub').textContent = sub;
  $('of').textContent = t
    ? `${sim ? 'Simulace: ' : ''}${nf(kcal)} z ${nf(need)} kcal${mode === 'climb' ? sc.note(Math.min(1, kcal / need)) : ''}`
    : '';
  $('alk').hidden = !(t && alk > 0);
  $('alk').textContent =
    `Z toho ${nf(alk)} kcal je z alkoholu. Energii mají, ale svaly ani regeneraci nenakrmí, tak doplň i jídlo.`;
  $('simopen').hidden = !t;
  $('simbox').hidden = !sim;
  document.querySelectorAll('[data-sc]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.sc === scene));
  $('hero').classList.toggle('small', tab !== 'dnes');
  $('plate').setAttribute(
    'aria-label',
    `${big} ${sub}. Panáček ${sc.say[mode === 'climb' && goal ? 'goal' : mode]}${alk > 0 ? ', kolem je mlha z alkoholu' : ''}.`,
  );
  moveHero({ kcal, alk, need, isNow }, jump === true || heroDay !== day);
  heroDay = day;
}
// Simulace: posuvníky hýbou panáčkem, nic se nezapisuje.
$('simopen').onclick = () => {
  if (sim) sim = null;
  else {
    const e = eaten(day).kcal,
      a = alcohol(day),
      top = Math.ceil((target(day).kcal * 1.5) / 100) * 100;
    sim = { food: Math.max(0, e - a), alk: a, scene };
    $('simfood').max = Math.max(top, sim.food);
    $('simalk').max = Math.max(1000, a);
    $('simfood').value = sim.food;
    $('simalk').value = sim.alk;
  }
  $('simopen').textContent = sim ? 'Zpět na skutečnost' : 'Simulace';
  drawHero();
  if (sim) $('simbox').scrollIntoView({ block: innerHeight < 1000 ? 'end' : 'nearest' });
};
$('simfood').oninput = $('simalk').oninput = () => {
  sim = { ...sim, food: num($('simfood').value), alk: num($('simalk').value) };
  drawHero(true);
};
function simOff() {
  sim = null;
  $('simopen').textContent = 'Simulace';
}
$('simsc').onclick = (ev) => {
  const v = ev.target.dataset.sc;
  if (!sim || v == null) return;
  sim.scene = +v;
  drawHero(true);
};
