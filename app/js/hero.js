// Picture of the day: the figure moves towards the goal with energy eaten. Too little = camp at the start, above
// expenditure = flying.
const DEMO = 2400;
let scene = -1;
// Polyline from the start to the given share, the last point is the figure's position.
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
// Where the figure is. Today starts at the camp; a finished day belongs there when under 75 % covered.
function heroMode(kcal, need, isNow) {
  if (!need) return 'camp';
  if (kcal > need + 100) return 'fly';
  return kcal / need < (isNow ? 0.15 : 0.75) ? 'camp' : 'climb';
}
// The food part is yellow, the alcohol part purple.
const FOOD_C = '#ffd95a',
  ALK_C = '#b07be0';
// Mountain: the figure walks a winding path, all visible at once.
function onMountain(mode, share, food, alk) {
  const line = trailTo(share),
    draw = (l, c) => `<polyline points="${l}" fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="bevel"/>`;
  $('h_path').innerHTML =
    (alk && share > food ? draw(line, ALK_C) : '') + (food > 0 ? draw(trailTo(food), FOOD_C) : '');
  return mode === 'camp' ? [470, 406] : mode === 'fly' ? [735, 180] : line.at(-1);
}
// Race: the figure stays centred and the landscape scrolls, distant layers slower.
function onCourse(mode, share, food, alk) {
  const x = mode === 'camp' ? 0 : share * TRACK,
    bar = (a, b, y, h, c) => (b > a ? `<path d="M${a} ${y}H${b}V${y + h}H${a}z" fill="${c}"/>` : ''),
    mini = (q) => 440 + 320 * q;
  $('w_near').setAttribute('transform', `translate(${600 - x} 0)`);
  $('w_mid').setAttribute('transform', `translate(${-x * 0.35} 0)`);
  $('w_far').setAttribute('transform', `translate(${-x * 0.12} 0)`);
  $('h_path').innerHTML =
    bar(0, Math.min(x, food * TRACK), ROAD_Y + 6, 6, FOOD_C) + (alk ? bar(food * TRACK, x, ROAD_Y + 6, 6, ALK_C) : '');
  $('h_mini').innerHTML =
    bar(440, 760, 411, 6, '#5d7f66') +
    bar(440, mini(food), 411, 6, FOOD_C) +
    (alk ? bar(mini(food), mini(share), 411, 6, ALK_C) : '') +
    `<path d="M758 402h4v24h-4zM762 402h14v10h-14z" fill="#f4f9fc"/><path d="M${mini(share) - 6} 406h12v16h-12z" fill="#ff6b81"/>`;
  return mode === 'fly' ? [745, 196] : [600, ROAD_Y + 6];
}
// only: over a third of the energy is from alcohol, so a coffin and the Grim Reaper replace the goal.
function paintHero({ kcal, alk, need, isNow, only, first }) {
  const real = heroMode(kcal, need, isNow),
    mode = only && real === 'fly' ? 'climb' : real,
    sc = SCENES[scene],
    share = need ? Math.min(1, kcal / need) : 0,
    food = need ? Math.min(1, Math.max(0, kcal - alk) / need) : 0,
    full = need && need - kcal < 50,
    goal = full && !only,
    age = ageOf(alk),
    [x, y] = (sc.trail ? onMountain : onCourse)(mode, share, food, alk > 0),
    size = sc.trail ? 5 : 9,
    q = sc.trail ? 2 : 3,
    pose = mode === 'camp' ? 'stand' : mode === 'fly' ? 'fly' : goal ? 'cheer' : 'move';
  // Basal stop: beside the path on the mountain, a flag by the road and a mark on the mini map on tracks.
  const q1 = need && first < need ? first / need : 0;
  $('h_stop').style.display = q1 ? '' : 'none';
  if (q1) {
    const [a, b] = sc.trail ? trailTo(q1).at(-1) : [q1 * TRACK, ROAD_Y - 14];
    $('h_stop').setAttribute('transform', `translate(${a} ${b})`);
    // On the mountain it flies left so the figure doesn't cover it.
    $('h_stopb').setAttribute('transform', sc.trail ? 'translate(-68 0)' : '');
    $('h_stopf').setAttribute('fill', kcal >= first ? '#ffd95a' : '#f4f9fc');
    if (!sc.trail) $('h_mini').innerHTML += `<path d="M${438 + 320 * q1} 404h4v18h-4z" fill="#f4f9fc"/>`;
  }
  $('h_flag').setAttribute('fill', goal ? '#19cfa9' : '#ff6b81');
  $('h_flag').parentNode.style.display = only && sc.trail ? 'none' : '';
  $('h_end').style.display = only ? '' : 'none';
  if ($('h_fans')) $('h_fans').style.display = only ? 'none' : '';
  $('h_fig').style.display = only && full ? 'none' : '';
  $('h_camp').style.display = mode === 'camp' || !sc.trail ? '' : 'none';
  $('h_fig').dataset.mode = mode;
  $('h_fig').dataset.age = age;
  // Feet are in grid row 12, the body centre in column 3.
  const k = pose !== 'fly' || sc.trail ? 1 : sc.pose === 'bike' ? 0.5 : 0.62,
    av = look.av || 0;
  $('h_fig').setAttribute('transform', `translate(${x - 3.5 * size * k} ${y - 12 * size * k}) scale(${k})`);
  // Ground shadow, none in the air.
  for (const [n, val] of Object.entries({ cx: x, cy: y, rx: size * (sc.pose === 'bike' && pose === 'move' ? 8 : 3.4) }))
    $('h_shadow').setAttribute(n, val);
  $('h_shadow').style.display = mode === 'fly' || (only && full) ? 'none' : '';
  const want = [scene, pose, age, av].join();
  if (figure !== want) {
    figure = want;
    $('h_move').innerHTML =
      pose === 'fly'
        ? `<g transform="translate(0 ${sc.pose === 'bike' ? -2 * size : 0}) scale(${size / 4})">${WING}</g>` +
          person(av, age, sc.pose, size, q)
        : person(av, age, pose === 'move' ? sc.pose : pose, size, q);
  }
  $('h_move').setAttribute('class', mode === 'fly' ? 'fly' : '');
}
let figure = '',
  heroNow = null,
  heroRun = 0,
  sim = null;
// The figure moves smoothly unless the user turned motion off in the system.
function moveHero(to, jump) {
  const from = heroNow,
    run = ++heroRun;
  if (
    jump ||
    !from ||
    from.need !== to.need ||
    from.isNow !== to.isNow ||
    from.only !== to.only ||
    from.first !== to.first ||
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
  // Without settings the simulation uses a sample goal.
  const own = target(day),
    t = own || (sim ? { kcal: DEMO, rmr: 1400 } : null),
    isNow = day === now(),
    need = t?.kcal || 0,
    kcal = sim ? sim.food + sim.alk : eaten(day).kcal,
    alk = sim ? sim.alk : alcohol(day),
    gap = Math.max(0, need - kcal),
    goal = !!t && gap < 50,
    only = sim ? alk > 0 && tooMuch(alk + Math.min(sim.mix, sim.food), kcal) : tooMuch(drinks(day), kcal),
    end = only && goal,
    mode = heroMode(kcal, need, isNow);
  const big = !t ? '…' : end ? 'Konec' : mode === 'fly' ? '+' + nf(kcal - need) : goal ? sc.top : nf(gap),
    sub = !t
      ? setKnown
        ? 'vyplň údaje v záložce Tělo'
        : 'načítám'
      : end
        ? 'alkohol tělo nevyživí, doplň jídlo'
        : mode === 'fly'
          ? 'kcal nad výdejem, letíš'
          : goal
            ? t.exAll > t.ex + 1
              ? 'cíl dne je splněný'
              : 'celý výdej je pokrytý'
            : day >= now() || sim
              ? 'kcal ještě chybí ' + sc.to
              : 'kcal chybělo ' + sc.to;
  $('big').textContent = big;
  $('sub').textContent = sub;
  $('of').textContent = t ? `${sim ? (own ? 'Simulace: ' : 'Ukázka: ') : ''}${nf(kcal)} z ${nf(need)} kcal` : '';
  const first = t?.rmr || 0;
  $('step').hidden = !t || goal || only || first >= need;
  $('step').textContent =
    kcal < first
      ? `1. cíl, bazál ${nf(first)} kcal: ${day >= now() || sim ? 'ještě' : 'chybělo'} ${nf(first - kcal)}`
      : `Bazál ${nf(first)} kcal máš, teď pohyb a aktivita`;
  $('km').hidden = !(t && sc.km);
  $('km').textContent = sc.km
    ? `${(sc.km * (mode === 'camp' ? 0 : Math.min(1, need ? kcal / need : 0))).toLocaleString(loc(), { maximumFractionDigits: 1 })} z ${sc.km.toLocaleString(loc())} km`
    : '';
  // The line keeps its place in the simulation so the picture doesn't jump.
  $('alk').hidden = !(t && (alk > 0 || sim));
  $('alk').style.visibility = alk > 0 ? '' : 'hidden';
  $('alk').textContent = only
    ? `Z alkoholu je víc než třetina energie, doplň jídlo`
    : `Z alkoholu ${nf(alk)} kcal, doplň i jídlo`;
  $('simopen').hidden = !!sim || (!t && !setKnown);
  $('simbox').hidden = !sim;
  document.querySelectorAll('[data-sc]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.sc === scene));
  $('hero').classList.toggle('small', tab !== 'dnes');
  $('plate').setAttribute(
    'aria-label',
    `${big} ${sub}. ${only ? 'Na konci trasy je rakev a smrtka. ' : ''}${end ? '' : `Panáček ${sc.say[mode === 'climb' && goal ? 'goal' : mode]}${alk > 0 ? ['', ', po alkoholu šediví', ', po alkoholu zestárl', set?.s === 'm' ? ', po alkoholu je z něj stařec' : ', po alkoholu je z něj stařena'][ageOf(alk)] : ''}.`}`.trim(),
  );
  moveHero({ kcal, alk, need, isNow, only, first }, jump === true || heroDay !== day);
  heroDay = day;
}
// Simulation: sliders move the figure, nothing is saved.
$('simopen').onclick = () => {
  if (sim) sim = null;
  else {
    const e = eaten(day).kcal,
      a = alcohol(day),
      top = Math.ceil(((target(day)?.kcal || DEMO) * 1.5) / 100) * 100;
    sim = { food: Math.max(0, e - a), alk: a, scene };
    // Beer and wine contain sugars too, counted as alcohol here.
    sim.mix = Math.max(0, drinks(day) - a);
    $('simfood').max = Math.max(top, sim.food);
    $('simalk').max = Math.max(top, a);
    $('simfood').value = sim.food;
    $('simalk').value = sim.alk;
  }
  drawHero();
  if (sim) $('simbox').scrollIntoView({ block: innerHeight < 1000 ? 'end' : 'nearest' });
};
$('simclose').onclick = () => {
  sim = null;
  drawHero();
  scrollTo({ top: 0 });
};
$('simfood').oninput = $('simalk').oninput = () => {
  sim = { ...sim, food: num($('simfood').value), alk: num($('simalk').value) };
  drawHero(true);
};
function simOff() {
  sim = null;
}
$('simsc').onclick = (ev) => {
  const v = ev.target.dataset.sc;
  if (!sim || v == null) return;
  sim.scene = +v;
  drawHero(true);
};
