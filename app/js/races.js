// Weekly reward: when every day from Monday to Sunday reaches the chosen limit, browsing races unlocks. The day's
// goal doesn't change. Basal is only the lowest limit, so the card always shows days with the whole goal too.
let races = {};
const weekOf = (k) => {
  const mon = shift(k, -((dt(k).getDay() + 6) % 7));
  return [...Array(7)].map((_, i) => shift(mon, i));
};
// Energy from alcohol doesn't count towards the reward.
const fed = (k) => {
  const t = target(k),
    e = eaten(k).kcal - alcohol(k);
  return !t || !(e > 0) ? 0 : e >= t.kcal * 0.97 ? 2 : e >= t.rmr * 0.99 ? 1 : 0;
};
const weekDone = (w) => w.every((k) => fed(k) >= (races.goal === 'full' ? 2 : 1));
// A complete week unlocks races until the end of the next one. Returns the last unlocked day, or nothing.
function racesUntil() {
  const w = weekOf(now());
  if (weekDone(w)) return shift(w[6], 7);
  return weekDone(weekOf(shift(now(), -7))) ? w[6] : '';
}
function drawWeek() {
  $('week').hidden = !set;
  $('wkfirst').hidden = !!set || !setKnown;
  if (!set) return;
  const w = weekOf(now()),
    need = races.goal === 'full' ? 2 : 1,
    t = target(now()),
    until = racesUntil(),
    ok = w.filter((k) => fed(k) >= need).length,
    full = w.filter((k) => fed(k) === 2).length,
    miss = w.some((k) => k < now() && fed(k) < need);
  $('wk').innerHTML = w
    .map((k) => {
      const f = fed(k),
        name = dt(k).toLocaleDateString(loc(), { weekday: 'long' }),
        say = f === 2 ? 'celý cíl' : f ? 'aspoň bazál' : k < now() ? 'nesplněno' : 'ještě přijde';
      return `<li class="f${f}${k === now() ? ' on' : ''}${!f && k < now() ? ' no' : ''}"><span class="vh">${name}: ${say}</span><b aria-hidden="true">${f === 2 ? '★' : f ? '✓' : k < now() ? '–' : ''}</b><small aria-hidden="true">${dt(k).toLocaleDateString(loc(), { weekday: 'short' })}</small></li>`;
    })
    .join('');
  $('wksay').innerHTML = until
    ? `<b>Závody jsou odemčené do ${dm(until)}.</b> <span>Tenhle týden zatím ${ok} ze 7 dní.</span>`
    : `<b>Tenhle týden ${ok} ze 7 dní.</b> <span>${
        miss
          ? 'Některý den nevyšel. Jestli jídlo jen chybí v zápisu, doplň ho. Jinak začíná nový týden v pondělí.'
          : need === 2
            ? 'Když každý den pokryješ celý cíl, odemknou se závody.'
            : `Když každý den sníš aspoň bazál ${nf(t.rmr)} kcal, odemknou se závody.`
      }</span>`;
  $('wknote').innerHTML =
    `<span>Celý cíl pokrytý ${full}×.</span> ` +
    (need === 1
      ? `<span>Bazál je jen nejnižší mez, k zotavení potřebuješ celý cíl, dnes ${nf(t.kcal)} kcal.</span> `
      : '') +
    (until
      ? '<span>Prohlížení je odměna, ne zelená na start. Kdy závodit, rozhodni s lékařem nebo fyzioterapeutem.</span>'
      : '');
  $('wkgoal').value = need === 2 ? 'full' : 'min';
  $('races').hidden = !until;
  $('racel').innerHTML = (races.list || [])
    .filter((r) => isD(r.date))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((r) => {
      const n = gapd(now(), r.date),
        name = own(r.name);
      return `<li><span>${/^https:\/\//.test(r.url || '') ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${name}</a>` : name}<small><span>${dm(r.date)}</span>, <span>${n > 0 ? `za ${n} ${dny(n)}` : n ? 'už proběhl' : 'dnes'}</span></small></span><button data-d data-race="${esc(r.id)}" aria-label="Smazat ${esc(r.name)}">Smazat</button></li>`;
    })
    .join('');
}
const raceSave = (v) => put('settings', 'races', { goal: 'min', list: [], ...races, ...v });
$('wkset').onclick = () => openSet();
$('wkgoal').onchange = () => raceSave({ goal: $('wkgoal').value });
$('racef').onsubmit = async (ev) => {
  ev.preventDefault();
  const r = { id: uid(), name: $('r_name').value.trim(), date: $('r_date').value, url: $('r_url').value.trim() };
  if (!r.name || !isD(r.date)) return;
  if (await raceSave({ list: [...(races.list || []), r] })) {
    $('racef').reset();
    $('raceadd').open = false;
  }
};
$('racel').onclick = async (ev) => {
  const id = ev.target.closest('[data-race]')?.dataset.race,
    list = races.list || [];
  if (id && (await raceSave({ list: list.filter((r) => r.id !== id) }))) toast('Smazáno.', () => raceSave({ list }));
};
