// Hora: panáček stoupá podle přijaté energie. Málo energie = tábor pod horou, víc než výdej = letí.
const TRAIL = [
    [462, 372],
    [664, 318],
    [532, 256],
    [654, 196],
    [572, 144],
    [600, 84],
  ],
  LEGS = TRAIL.slice(1).map((q, i) => Math.hypot(q[0] - TRAIL[i][0], q[1] - TRAIL[i][1])),
  TRAIL_LEN = LEGS.reduce((a, b) => a + b);
// Lomená čára od začátku cesty po daný podíl, poslední bod je poloha panáčka.
function trailTo(share) {
  let left = Math.min(1, share) * TRAIL_LEN;
  const out = [TRAIL[0]];
  for (let i = 0; i < LEGS.length && left > 0; i++) {
    const k = Math.min(1, left / LEGS[i]),
      [a, b] = [TRAIL[i], TRAIL[i + 1]];
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    left -= LEGS[i];
  }
  return out;
}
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
function scenery() {
  const tri = (x, y, w, h, c, cap) =>
    `<path d="M${x - w} ${y + h}L${x} ${y}L${x + w} ${y + h}z" fill="${c}"/>` +
    (cap
      ? `<path d="M${x} ${y}l${w * 0.24} ${h * 0.24}l${-w * 0.1} ${-h * 0.03}l${-w * 0.1} ${h * 0.07}l${-w * 0.09} ${-h * 0.07}l${-w * 0.19} ${h * 0.03}z" fill="${cap}"/>`
      : '');
  const cloud = (x, y, o, c = '#e8eef6') =>
      `<g transform="translate(${x} ${y})" fill="${c}" opacity="${o}"><path d="M24 0h72v12h24v12h24v14H0V24h24z"/></g>`,
    tree = (x, y) =>
      `<path d="M${x} ${y - 40}l9 14h-5l9 14h-5l8 12h-32l8-12h-5l9-14h-5z" fill="#143524"/><path d="M${x - 3} ${y}h6v8h-6z" fill="#4a2f22"/>`;
  return `<g class="mt"><g shape-rendering="crispEdges"><path d="M860 40h56v56h-56z" fill="#ffe9a3"/><path d="M868 48h40v40h-40z" fill="#fff6cf"/>${cloud(140, 66, 0.75)}${cloud(985, 96, 0.6)}${cloud(330, 24, 0.45)}</g>
 ${tri(170, 170, 210, 230, '#5f8fb5')}${tri(400, 130, 230, 270, '#5585ad', '#c4d9ea')}${tri(835, 140, 230, 260, '#5585ad', '#c4d9ea')}${tri(1080, 170, 220, 230, '#5f8fb5')}${tri(270, 240, 190, 170, '#3c5b72', '#e6f0f7')}${tri(960, 230, 200, 180, '#3c5b72', '#e6f0f7')}
 ${tri(600, 76, 262, 330, '#2d4757')}<path d="M600 76L862 406H640L618 300l22-60-30-70z" fill="#22394a"/><path d="M600 76l52 66-22-7-18 19-16-22-20 16-10-13-22 11z" fill="#f4f9fc"/>
 <polyline points="${TRAIL}" fill="none" stroke="#dfeaf0" stroke-width="4" stroke-dasharray="4 10" opacity=".85"/><g id="h_path"></g></g>
 <path d="M0 388L190 356L390 380L560 368L760 384L950 354L1200 376V430H0z" fill="#3f6f43"/><path d="M0 412L420 398L800 410L1200 394V430H0z" fill="#234a2d"/>${[60, 96, 150, 352, 388, 846, 890, 1080, 1124].map((x, i) => tree(x, 380 + (i % 3) * 8)).join('')}
 <g class="mt" shape-rendering="crispEdges"><path d="M598 34h4v48h-4z" fill="#f4f9fc"/><path id="h_flag" d="M602 34h34v8h-8v8h8v8h-34z"/>
 <g id="h_camp">${CAMP}</g><g id="h_fig"><g id="h_move"></g></g>
 <g id="h_fog"><g class="drift">${cloud(430, 170, 1, '#b79bd6')}${cloud(610, 226, 1, '#a488c9')}</g><g class="drift back">${cloud(560, 118, 1, '#c6aee0')}${cloud(470, 290, 1, '#a488c9')}${cloud(650, 316, 1, '#b79bd6')}</g></g></g>`;
}
// Kde panáček je. Dnešek začíná v táboře, u skončeného dne do tábora patří pokrytí pod 75 %.
function heroMode(kcal, need, isNow) {
  if (!need) return 'camp';
  if (kcal > need + 100) return 'fly';
  return kcal / need < (isNow ? 0.15 : 0.75) ? 'camp' : 'climb';
}
function paintHero({ kcal, alk, need, isNow }) {
  const mode = heroMode(kcal, need, isNow),
    share = need ? Math.min(1, kcal / need) : 0,
    food = need ? Math.min(1, Math.max(0, kcal - alk) / need) : 0,
    line = trailTo(share),
    over = Math.min(1, (kcal - need) / (need * 0.4 || 1)),
    at = mode === 'camp' ? [452, 404] : mode === 'fly' ? [700, 172 - 44 * over] : line.at(-1);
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
  $('h_fig').setAttribute('transform', `translate(${at[0] - 14} ${at[1] - 48})`);
  if ($('h_fig').dataset.mode !== mode) {
    $('h_fig').dataset.mode = mode;
    $('h_move').innerHTML = mode === 'fly' ? WING + CLIMBER : CLIMBER + STICK;
  }
  $('h_move').setAttribute('class', (mode === 'fly' ? 'fly' : '') + (alk > 0 ? ' tipsy' : ''));
  $('h_fog').style.opacity = alk > 0 ? Math.min(0.85, 0.3 + alk / 700) : 0;
}
let heroNow = null,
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
  if (!$('h_path')) $('plate').innerHTML = scenery();
  const t = target(day),
    isNow = day === now(),
    need = t?.kcal || 0,
    kcal = sim ? sim.food + sim.alk : eaten(day).kcal,
    alk = sim ? sim.alk : alcohol(day),
    gap = Math.max(0, need - kcal),
    goal = !!t && gap < 50,
    mode = heroMode(kcal, need, isNow);
  const big = !t ? '…' : mode === 'fly' ? '+' + nf(kcal - need) : goal ? 'Vrchol' : nf(gap),
    sub = !t
      ? setKnown
        ? 'vyplň údaje v záložce Tělo'
        : 'načítám'
      : mode === 'fly'
        ? 'kcal nad výdejem, letíš'
        : goal
          ? 'celý výdej je pokrytý'
          : isNow || sim
            ? 'kcal ještě chybí na vrchol'
            : 'kcal chybělo na vrchol';
  $('big').textContent = big;
  $('sub').textContent = sub;
  $('of').textContent = t ? `${sim ? 'Simulace: ' : ''}${nf(kcal)} z ${nf(need)} kcal` : '';
  $('alk').hidden = !(t && alk > 0);
  $('alk').textContent =
    `Z toho ${nf(alk)} kcal je z alkoholu. Energii mají, ale svaly ani regeneraci nenakrmí, tak doplň i jídlo.`;
  $('simopen').hidden = !t;
  $('simbox').hidden = !sim;
  $('hero').classList.toggle('small', tab !== 'dnes');
  $('plate').setAttribute(
    'aria-label',
    `${big} ${sub}. Panáček ${{ camp: 'je v táboře pod horou', climb: goal ? 'stojí na vrcholu' : 'stoupá na horu', fly: 'letí nad horou' }[mode]}${alk > 0 ? ', kolem hory je mlha z alkoholu' : ''}.`,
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
    sim = { food: Math.max(0, e - a), alk: a };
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
  sim = { food: num($('simfood').value), alk: num($('simalk').value) };
  drawHero(true);
};
function simOff() {
  sim = null;
  $('simopen').textContent = 'Simulace';
}
