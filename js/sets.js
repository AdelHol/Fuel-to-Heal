// Uložená jídla: víc potravin s gramy pod jedním názvem, zapíšou se jedním klepnutím.
let sets = [],
  setItems = [];
const setKcal = (s) => s.items.reduce((a, x) => a + num(x.kcal), 0),
  count = (n) => `${n} ${n === 1 ? 'potravina' : n < 5 ? 'potraviny' : 'potravin'}`;
const setRow = (s) =>
  `<li><span>${own(s.name)}<small>${nf(setKcal(s))} kcal, ${count(s.items.length)}</small><small>${s.items.map((x) => named(x.name)).join(', ')}</small></span><button data-sx="${esc(s.id)}" aria-label="Smazat ${esc(s.name)}">Smazat</button><button class="plus" data-sa="${esc(s.id)}" aria-label="Přidat ${esc(s.name)}">+</button></li>`;
function nameSet(k) {
  setItems = meals
    .filter((m) => m.date === day && (CHOD[m.meal] ? m.meal : '') === k)
    .sort((a, b) => (a.at || 0) - (b.at || 0));
  if (!setItems.length) return;
  $('sd_name').value = tell(CHOD[k] || 'Moje jídlo');
  $('sd_list').innerHTML = setItems
    .map(
      (m) =>
        `<li><span>${named(m.name)}<small>${m.g ? grams(m.g) + ', ' : ''}${nf(num(m.kcal))} kcal</small></span></li>`,
    )
    .join('');
  $('sd').showModal();
}
$('sf').onsubmit = async (ev) => {
  ev.preventDefault();
  const name = $('sd_name').value.trim() || tell('Moje jídlo');
  const items = setItems.map((m) => ({
    name: m.name,
    g: m.g ?? null,
    ...Object.fromEntries(ef.map((k) => [k, m[k] ?? null])),
  }));
  if (!(await put('sets', uid(), { name, items }))) return;
  $('sd').close();
  toast('Uloženo mezi Moje jídla.');
};
async function setClick(b) {
  const s = sets.find((x) => x.id === (b.dataset.sa || b.dataset.sx));
  if (!s) return;
  if (b.dataset.sa) {
    b.disabled = true;
    await addMeals(s.items, 'db', day);
    b.disabled = false;
  } else if (await del('sets', s.id)) toast('Smazáno.', () => put('sets', s.id, strip(s)));
}
