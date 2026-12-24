// Vitaminy a doplňky: seznam toho, co užívá, a denní odškrtnutí. Neodškrtnutý den se počítá jako nula.
let vits = [],
  vitlog = [],
  vitEd = null,
  vitCode = '';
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
  if (!l.length) l.push('<span>složení chybí, do nutrientů se nepočítá</span>');
  return (v.n !== 1 ? v.n.toLocaleString(loc()) + '× · ' : '') + l.join(', ');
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
        return `<li><span data-vq="${esc(v.id)}">${own(v.name)}<small>${vitDose(on || v)}</small></span><button data-vt="${esc(v.id)}" aria-pressed="${!!on}">${on ? '✓ Hotovo' : 'Vzít'}</button>${vits.includes(v) ? `<button data-ve="${esc(v.id)}">Upravit</button>` : ''}</li>`;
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
function openVit(v, code) {
  vitEd = v || null;
  vitCode = v?.code || code || '';
  $('vf').reset();
  $('v_name').value = v?.name || '';
  $('v_n').value = v?.n || 1;
  $('v_other').value = v?.other || '';
  for (const k of MK) $('v_' + k).value = v?.[k] ? +num(v[k]).toFixed(3) : '';
  $('v_unit').value = 'µg';
  $('v_err').textContent = $('v_msg').textContent = '';
  $('v_more').open = !!v;
  $('v_shotrow').hidden = !window.claude?.local;
  $('v_del').hidden = !v;
  $('vd').showModal();
}
$('v_nut').innerHTML = M.map(([k, l, u]) =>
  k === 'd'
    ? `<label>${l}<span class="pair"><input id="v_d" type="number" min="0" step="any" inputmode="decimal"><select id="v_unit" aria-label="Jednotka vitaminu D"><option>µg</option><option>IU</option></select></span></label>`
    : `<label>${l}, ${u}<input id="v_${k}" type="number" min="0" step="any" inputmode="decimal"></label>`,
).join('');
const vitCount = (id) => Math.min(50, num($(id).value)) || 1;
$('vf').onsubmit = async (ev) => {
  ev.preventDefault();
  const per = vitCount('v_per'),
    fresh = !vitEd,
    v = {
      id: vitEd?.id || uid(),
      name: $('v_name').value.trim(),
      n: vitCount('v_n'),
      other: $('v_other').value.trim(),
    };
  if (vitCode) v.code = vitCode;
  // Ukládá se složení jedné tablety.
  for (const k of MK) {
    const x = num($('v_' + k).value) / per;
    if (x) v[k] = k === 'd' && $('v_unit').value === 'IU' ? x / IU : x;
  }
  if (!v.name || !(await put('vits', v.id, v))) return;
  $('vd').close();
  // Nově zadaný doplněk se rovnou zapíše na otevřený den.
  if (fresh) await vitTake(v, v.n);
};
// Zapíše doplněk na otevřený den s daným počtem tablet, místo dřívějšího zápisu téhož.
async function vitTake(v, n) {
  const d = day,
    was = vitDay(d);
  if (!(await vitSave([...was.filter((x) => x.id !== v.id), { ...v, n }]))) return;
  toast(`Zapsáno: ${v.name}, ${n.toLocaleString(loc())}×.`, () =>
    was.length ? put('vitlog', d, { date: d, items: was }) : del('vitlog', d),
  );
}
let vitQ = null;
function askVit(v) {
  vitQ = v;
  $('vq_name').innerHTML = own(v.name);
  $('vq_n').value = vitDay(day).find((x) => x.id === v.id)?.n || v.n || 1;
  $('vqd').showModal();
}
$('vq').onsubmit = async (ev) => {
  ev.preventDefault();
  $('vqd').close();
  await vitTake(vitQ, vitCount('vq_n'));
};
// Známý kód se zeptá jen na počet. U nového se zkusí dohledat značka a název, složení databáze spolehlivě nemá.
$('vitbar').onchange = async (ev) => {
  const f = ev.target.files[0];
  ev.target.value = '';
  if (!f) return;
  toast('Čtu čárový kód…');
  const c = await small(f)
    .then(readCode)
    .catch(() => null);
  if (!c) return toast('Kód se nepodařilo přečíst. Vyfoť ho zblízka a rovně, nebo doplněk přidej ručně.');
  $('toast').hidden = true;
  const v = vits.find((x) => x.code === c);
  if (v) return askVit(v);
  openVit(null, c);
  const m = (t) => vitCode === c && !vitEd && ($('v_msg').textContent = t);
  m('Hledám značku a název…');
  const x = await window.claude?.local?.label?.(c).catch(() => null);
  if (vitCode !== c || !$('vd').open) return;
  if (x?.name && !$('v_name').value) $('v_name').value = x.name;
  m(
    x?.name
      ? 'Nalezeno v Open Food Facts. Zkontroluj název a zadej počet tablet.'
      : 'Tenhle kód v databázi není. Napiš značku a název, příště už ho poznám.',
  );
};
// Složení z etikety. Co není jednoznačné, zůstane prázdné: víc různých čísel u jedné látky, chybějící jednotka.
const VITRE = {
  ca: /vapnik|calcium|kalcium/,
  fe: /zelez|\biron\b/,
  mg: /horcik|magnesi/,
  zn: /zinek|\bzinc\b/,
  d: /vitamin\s*d[23]?(?!\d)|cholekalciferol|cholecalciferol/,
  b12: /b\s?12|kobalamin|cobalamin/,
};
function vitSheet(text) {
  const L = text.split('\n').map((l) =>
      fold(l)
        .replace(/[|_]/g, ' ')
        .replace(/\u03bc/g, 'µ'),
    ),
    x = {};
  for (const [k, re] of Object.entries(VITRE)) {
    const found = [];
    for (const l of L) {
      const at = l.match(re);
      if (!at) continue;
      // Jen po další látku na stejném řádku.
      let t = l.slice(at.index + at[0].length);
      for (const [o, r] of Object.entries(VITRE)) if (o !== k && r.test(t)) t = t.slice(0, t.search(r));
      const v = [...t.matchAll(/(\d{1,3}(?: \d{3})+|\d+(?:[.,]\d+)?)\s*(mg|g|mcg|[µupyh]g|iu|m\. ?j\.?)(?![a-z])/g)]
        .map(([, n, u]) => {
          const a = Number(n.replace(/ /g, '').replace(',', '.')),
            micro = k === 'd' || k === 'b12';
          if (/iu|j/.test(u)) return k === 'd' ? a / IU : null;
          if (u === 'g') return null;
          return u === 'mg' ? (micro ? a * 1000 : a) : micro ? a : a / 1000;
        })
        .filter((n) => n > 0);
      if (v.length) found.push({ v, pc: /%/.test(l) });
    }
    // Tabulka s procenty doporučené dávky má přednost před názvem sloučeniny.
    const use = found.some((f) => f.pc) ? found.filter((f) => f.pc) : found,
      all = use.flatMap((f) => f.v);
    if (all.length && all.every((n) => Math.abs(n - all[0]) <= all[0] * 0.02)) x[k] = +all[0].toFixed(3);
  }
  const per = new Set(
    L.filter((l) => /denni|davk|davce|serving|obsah/.test(l)).flatMap((l) =>
      [...l.matchAll(/(?:^|\D)(\d{1,2})\s*(?:x\s*)?(?:tablet|tabl|tbl|tobol|kaps|kapk|pastil|softgel|capsul)/g)].map(
        (m) => +m[1],
      ),
    ),
  );
  if (per.size === 1 && [...per][0] <= 10) x.per = [...per][0];
  return x;
}
// Kde se anglické a české čtení neshodnou, zůstane pole prázdné.
const vitJoin = (a, b) =>
  Object.fromEntries(
    [...MK, 'per']
      .map((k) => [k, a[k] == null ? b[k] : b[k] == null || a[k] === b[k] ? a[k] : null])
      .filter(([, v]) => v),
  );
$('v_shot').onchange = async (ev) => {
  const f = ev.target.files[0],
    m = (t) => ($('v_msg').textContent = t),
    id = vitEd?.id;
  ev.target.value = '';
  if (!f) return;
  m('Čtu etiketu, může to trvat i minutu…');
  try {
    const x = await ocr([f], vitSheet, vitJoin, (v) => MK.some((k) => v[k]));
    if (!$('vd').open || vitEd?.id !== id) return;
    const got = MK.filter((k) => x[k]);
    if (!got.length) return m('Složení jsem nepřečetla. Vyfoť tabulku zblízka a rovně, nebo ho opiš.');
    for (const k of got) $('v_' + k).value = x[k];
    if (x.d) $('v_unit').value = 'µg';
    if (x.per) $('v_per').value = x.per;
    $('v_more').open = true;
    m('Opsáno. Porovnej čísla s etiketou a zkontroluj, pro kolik tablet platí.');
  } catch (e) {
    m('Čtení se nepovedlo, zkus to znovu nebo složení opiš.');
  }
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
  const { vt, ve } = ev.target.closest('button')?.dataset || {},
    q = ev.target.closest('[data-vq]')?.dataset.vq,
    known = q && (vits.find((v) => v.id === q) || vitDay(day).find((v) => v.id === q));
  if (known) return askVit(known);
  if (ve) openVit(vits.find((v) => v.id === ve));
  if (!vt) return;
  const t = vitDay(day),
    v = vits.find((x) => x.id === vt);
  if (t.some((x) => x.id === vt)) vitSave(t.filter((x) => x.id !== vt));
  else if (v) vitSave([...t, v]);
};
