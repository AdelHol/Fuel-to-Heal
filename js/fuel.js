// Food around workouts: how to split the day's goal before, during and after. It never adds anything to the goal.
// Carbs before 1-2 g/kg, during 30-60 g an hour from 60 min on, after 1 g/kg with 0.3 g/kg protein. Within the ranges
// of doi.org/10.1007/s40279-022-01757-1 and the ISSN nutrient timing position stand (doi.org/10.1186/s12970-017-0189-4).
function fuelFor(w) {
  if (w.min < 30 || (['yoga', 'walk'].includes(w.g) && w.min < 90)) return null;
  return {
    pre: w.min < 60 ? 1 : w.min < 90 ? 1.5 : 2,
    hour: w.min < 60 ? 0 : w.min < 150 ? 30 : 60,
    post: 1,
  };
}
// Each option: foods with their share of the carbs. The last food without a share fills up the protein.
const FUEL = {
  pre: [
    [
      ['Ovesné vločky', 0.45],
      ['Banán', 0.35],
      ['Med', 0.2],
    ],
    [
      ['Rohlík, bílé pečivo', 0.75],
      ['Džem', 0.25],
    ],
  ],
  mid: [[['Banán', 1]], [['Datle', 1]], [['Sportovní nápoj', 1]]],
  post: [
    [['Rýže bílá, vařená', 1], ['Kuřecí prsa, pečená']],
    [['Rohlík, bílé pečivo', 0.6], ['Banán', 0.4], ['Tvaroh nízkotučný']],
  ],
};
function fuelFoods(option, carbs, protein) {
  let left = protein;
  return option
    .map(([name, share]) => {
      const x = BASIC.find((b) => b.name === name);
      if (!x) return null;
      const g = Math.round((share ? (carbs * share) / x.c : Math.max(0, left) / x.p) * 20) * 5;
      left -= (g * x.p) / 100;
      return g ? scale(x, g) : null;
    })
    .filter(Boolean);
}
// Phases of all workouts of the day. A finished workout only needs the food after it.
function fuelPlan(k) {
  const t = target(k);
  if (!t || k < now()) return [];
  const tr = train(k),
    // Manual entries for today may still be ahead, only Garmin records are surely finished.
    list = [
      ...tr.done.map((w) => ({ w, done: !w.hand })),
      ...tr.pl.filter((w) => !w.hit).map((w) => ({ w, done: false })),
    ].map((x) => ({ ...x, f: fuelFor(x.w) })),
    sum = list.reduce(
      (s, { w, f, done }) => s + (f ? (done ? 0 : f.pre * set.w + (f.hour * w.min) / 60) + f.post * set.w : 0),
      0,
    ),
    // With several workouts keep part of the day's carbs for normal meals.
    fit = sum ? Math.min(1, (0.85 * t.c) / sum) : 1;
  return list.map(({ w, f, done }) => ({
    w,
    done,
    parts: !f
      ? []
      : [
          ...(done
            ? []
            : [
                { id: 'pre', c: f.pre * set.w * fit, p: 0 },
                ...(f.hour ? [{ id: 'mid', c: ((f.hour * w.min) / 60) * fit, p: 0, hour: f.hour * fit }] : []),
              ]),
          { id: 'post', c: f.post * set.w * fit, p: 0.3 * set.w },
        ],
  }));
}
const PHASE = { pre: 'Před, 1 až 3 hodiny předem', mid: 'Během', post: 'Po, do 2 hodin' };
function drawFuel() {
  const l = BASIC.length ? fuelPlan(day) : [];
  $('fuel').hidden = !set || day < now();
  $('fuellist').innerHTML =
    l
      .map(({ w, done, parts }, i) => {
        const head = `<h3><span>${T[w.g][0]}, ${w.min} min</span></h3>`;
        if (!parts.length) return head + '<p>Tady stačí běžné jídlo během dne.</p>';
        return (
          head +
          (done ? '<p class="note">Hotovo, teď je na řadě jídlo po aktivitě.</p>' : '') +
          parts
            .map(
              (x, j) =>
                `<div class="phase"><div><b>${PHASE[x.id]}</b> <span>sacharidy ${nf(x.c)} g${x.p ? `, bílkoviny ${nf(x.p)} g` : ''}${x.hour ? `, asi ${nf(x.hour)} g za hodinu` : ''}</span></div><ul>` +
                FUEL[x.id]
                  .map((o, n) => {
                    const foods = fuelFoods(o, x.c, x.p);
                    return `<li><span>${foods.map((f) => `<span>${named(f.name)}</span> ${nf(f.g)} g`).join(' + ')}<small>${nf(foods.reduce((s, f) => s + f.kcal, 0))} kcal</small></span><button data-fuel="${i}.${j}.${n}">Zapsat</button></li>`;
                  })
                  .join('') +
                '</ul></div>',
            )
            .join('')
        );
      })
      .join('') || '<p>Přidej, co máš v plánu, a ukážu, kolik sníst před, během a po.</p>';
}
$('fuellist').onclick = async (ev) => {
  const b = ev.target.closest('[data-fuel]');
  if (!b) return;
  const [i, j, n] = b.dataset.fuel.split('.').map(Number),
    x = fuelPlan(day)[i].parts[j];
  b.disabled = true;
  await addMeals(fuelFoods(FUEL[x.id][n], x.c, x.p), 'db', day);
  b.disabled = false;
};
basicP.then(() => drawFuel());
