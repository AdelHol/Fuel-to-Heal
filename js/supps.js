// Vitaminy a doplňky: seznam toho, co užívá, a denní odškrtnutí. Neodškrtnutý den se počítá jako nula.
let vits = [],
  vitlog = [],
  vitEd = null;
const IU = 40; // 1 µg vitaminu D je 40 IU
// Horní hranice EFSA pro dospělé. Hořčík se týká jen doplňků, ostatní celého příjmu.
const VMAX = { ca: 2500, mg: 250, zn: 25, d: 100, fe: 40 };
const vitDay = (k) => vitlog.find((x) => x.date === k)?.items || [],
  // Dávka se do dne ukládá celá, takže pozdější úprava doplňku nezmění historii.
  vitSum = (k) =>
    Object.fromEntries(MK.map((n) => [n, vitDay(k).reduce((s, x) => s + num(x[n]) * (num(x.n) || 1), 0)]));
const vitDose = (v) => {
  const l = M.filter(([k]) => num(v[k])).map(
    ([k, n, u]) =>
      `<span>${n}</span> ${nu(num(v[k]) * v.n, k)} ${u}${k === 'd' ? ` (${nf(num(v.d) * v.n * IU)} IU)` : ''}`,
  );
  if (v.other) l.push(own(v.other));
  return (v.n > 1 ? v.n + '× · ' : '') + l.join(', ');
};
function drawVits() {
  $('vitbox').hidden = !nt;
  if (!nt) return;
  const taken = vitDay(day),
    // Smazaný doplněk zůstane vidět u dne, kdy ho vzala.
    rows = [...vits, ...taken.filter((x) => !vits.some((v) => v.id === x.id))];
  $('vits').innerHTML =
    rows
      .map((v) => {
        const on = taken.find((x) => x.id === v.id);
        return `<li><span>${own(v.name)}<small>${vitDose(on || v)}</small></span><button data-vt="${esc(v.id)}" aria-pressed="${!!on}">${on ? '✓ Vzala jsem' : 'Vzít'}</button>${vits.includes(v) ? `<button data-ve="${esc(v.id)}">Upravit</button>` : ''}</li>`;
      })
      .join('') || '<li><span>Zatím žádný doplněk.</span></li>';
  $('vitall').hidden = vits.filter((v) => !taken.some((x) => x.id === v.id)).length < 2;
  const s = vitSum(day),
    e = eaten(day),
    over = M.filter(([k]) => VMAX[k] && s[k] > 0 && s[k] + (k === 'mg' ? 0 : e[k]) > VMAX[k]);
  $('vitwarn').innerHTML = over.length
    ? over.map(([k, n, u]) => `<span>${n}</span>: <span>nad horní hranicí ${VMAX[k]} ${u} za den.</span> `).join('') +
      '<span>Dlouhodobě to prober s lékařkou.</span>'
    : '';
}
const vitSave = (items) => (items.length ? put('vitlog', day, { date: day, items }) : del('vitlog', day));
function openVit(v) {
  vitEd = v || null;
  $('vf').reset();
  $('v_name').value = v?.name || '';
  $('v_n').value = v?.n || 1;
  $('v_other').value = v?.other || '';
  for (const k of MK) $('v_' + k).value = v?.[k] || '';
  $('v_unit').value = 'µg';
  $('v_err').textContent = '';
  $('v_del').hidden = !v;
  $('vd').showModal();
}
$('v_nut').innerHTML = M.map(([k, l, u]) =>
  k === 'd'
    ? `<label>${l}<span class="pair"><input id="v_d" type="number" min="0" step="any" inputmode="decimal"><select id="v_unit" aria-label="Jednotka vitaminu D"><option>µg</option><option>IU</option></select></span></label>`
    : `<label>${l}, ${u}<input id="v_${k}" type="number" min="0" step="any" inputmode="decimal"></label>`,
).join('');
$('vf').onsubmit = async (ev) => {
  ev.preventDefault();
  const v = {
    id: vitEd?.id || uid(),
    name: $('v_name').value.trim(),
    n: Math.max(1, Math.round(num($('v_n').value)) || 1),
    other: $('v_other').value.trim(),
  };
  for (const k of MK) {
    const x = num($('v_' + k).value);
    if (x) v[k] = k === 'd' && $('v_unit').value === 'IU' ? x / IU : x;
  }
  if (!v.name) return;
  if (!v.other && !MK.some((k) => v[k])) return ($('v_err').textContent = 'Vyplň aspoň jednu látku z etikety.');
  if (await put('vits', v.id, v)) $('vd').close();
};
$('v_del').onclick = async () => {
  const v = vitEd;
  if (v && (await del('vits', v.id))) {
    $('vd').close();
    toast('Smazáno.', () => put('vits', v.id, v));
  }
};
$('vitnew').onclick = () => openVit();
$('vitall').onclick = () => {
  const t = vitDay(day);
  vitSave([...t, ...vits.filter((v) => !t.some((x) => x.id === v.id))]);
};
$('vits').onclick = (ev) => {
  const { vt, ve } = ev.target.closest('button')?.dataset || {};
  if (ve) openVit(vits.find((v) => v.id === ve));
  if (!vt) return;
  const t = vitDay(day),
    v = vits.find((x) => x.id === vt);
  if (t.some((x) => x.id === vt)) vitSave(t.filter((x) => x.id !== vt));
  else if (v) vitSave([...t, v]);
};
