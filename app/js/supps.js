// Vitamins and supplements: the list and daily ticks. An unticked day counts as zero.
let vits = [],
  vitlog = [],
  vitEd = null,
  vitCode = '';
const IU = 40; // 1 µg of vitamin D is 40 IU
// EFSA upper levels for adults. Magnesium is for supplements only, the others for total intake.
const VMAX = { ca: 2500, mg: 250, zn: 25, d: 100, fe: 40 };
const vitDay = (k) => vitlog.find((x) => x.date === k)?.items || [],
  // The full dose is saved with the day, so later edits don't change history.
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
    // A deleted supplement stays visible on days it was taken.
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
  vitHits();
  $('v_shotrow').hidden = !window.claude?.local;
  $('v_del').hidden = !v;
  $('vd').showModal();
}
$('v_nut').innerHTML = M.map(([k, l, u]) =>
  k === 'd'
    ? `<label>${l}<span class="pair"><input id="v_d" type="number" min="0" step="any" inputmode="decimal"><select id="v_unit" aria-label="Jednotka vitaminu D"><option>µg</option><option>IU</option></select></span></label>`
    : `<label>${l}, ${u}<input id="v_${k}" type="number" min="0" step="any" inputmode="decimal"></label>`,
).join('');
// Supplements with composition per tablet (or scoop) found on sellers' pages. European and Australian versions
// differ, so they are separate. The user compares them with the label before saving.
const VITDB = [
  { name: 'Pillar Performance Ultra Omega, kapsle', other: 'omega-3 1500 mg (EPA 540 mg, DHA 360 mg)' },
  { name: 'Pillar Performance Triple Magnesium, tablety (EU)', mg: 125 },
  { name: 'Pillar Performance Triple Magnesium, tablety (Austrálie)', mg: 155 },
  { name: 'Pillar Performance Triple Magnesium, prášek 5 g (Austrálie)', mg: 310 },
  {
    name: 'Pillar Performance Ultra B Active',
    b12: 300,
    other: 'B1 79 mg, B2 30 mg, B3 100 mg, B5 50 mg, B6 15 mg, folát 500 µg, biotin 100 µg',
  },
  { name: 'Pillar Performance Ultra Immune C, prášek 5 g', zn: 15, d: 25, other: 'vitamin C 1000 mg' },
];
let vHits = [];
// Own supplements and known products are searched while typing, Open Food Facts only on tap because of its query
// limit.
function vitHits(far = []) {
  const q = $('v_name').value.trim(),
    w = fold(q)
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
    fits = (x) => w.every((t) => fold(x.name).includes(t)),
    on = !vitEd && q.length > 1 && w.length > 0;
  vHits = on
    ? [...vits.filter(fits), ...VITDB.filter((x) => fits(x) && !vits.some((v) => v.name === x.name)), ...far]
    : [];
  $('v_hits').innerHTML = vHits
    .slice(0, 12)
    .map(
      (x, i) =>
        `<li><span data-vh="${i}">${own(x.name)}<small>${x.id || !far.includes(x) ? vitDose({ n: 1, ...x }) : 'Open Food Facts, složení doplníš'}</small></span><button type="button" data-vh="${i}" aria-label="Vybrat ${esc(x.name)}">+</button></li>`,
    )
    .join('');
  $('v_far').hidden = !on || !window.claude?.local?.labels;
}
$('v_name').oninput = () => vitHits();
$('v_far').onclick = async () => {
  const q = $('v_name').value.trim(),
    m = (t) => ($('v_msg').textContent = t);
  $('v_far').disabled = true;
  m('Hledám v Open Food Facts…');
  const l = await claude.local.labels(q).catch(() => null);
  $('v_far').disabled = false;
  if (!$('vd').open || $('v_name').value.trim() !== q) return m('');
  vitHits(l || []);
  m(
    l?.length
      ? 'Vyber výrobek ze seznamu.'
      : l
        ? 'Nic jsem nenašla. Nech značku a název tak, jak je máš, a zadej počet tablet.'
        : 'Databáze teď neodpověděla, zkus to za chvíli.',
  );
};
$('v_hits').onclick = (ev) => {
  const x = vHits[ev.target.closest('[data-vh]')?.dataset.vh];
  if (!x) return;
  // Already in the list: only the count is needed.
  if (x.id) {
    $('vd').close();
    return askVit(x);
  }
  $('v_name').value = x.name;
  if (x.code) vitCode = x.code;
  const full = MK.some((k) => x[k]) || x.other;
  if (full) {
    for (const k of MK) $('v_' + k).value = x[k] || '';
    $('v_unit').value = 'µg';
    $('v_per').value = 1;
    $('v_other').value = x.other || '';
  }
  // The composition stays visible in the row and the form stays collapsed, so Save is within reach.
  $('v_hits').innerHTML = full ? `<li><span><small>${vitDose({ n: 1, ...x })}</small></span></li>` : '';
  $('v_far').hidden = true;
  $('v_more').open = !full;
  $('v_msg').textContent = full
    ? 'Složení je ze stránek prodejce a platí pro jeden kus. Porovnej ho s etiketou a zadej počet tablet.'
    : 'Zadej počet tablet. Složení můžeš opsat nebo vyfotit z etikety.';
};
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
  // Composition is stored per tablet.
  for (const k of MK) {
    const x = num($('v_' + k).value) / per;
    if (x) v[k] = k === 'd' && $('v_unit').value === 'IU' ? x / IU : x;
  }
  if (!v.name || !(await put('vits', v.id, v))) return;
  $('vd').close();
  // A new supplement is logged for the open day at once.
  if (fresh) await vitTake(v, v.n);
};
// Logs a supplement for the open day with the given count, replacing an earlier entry of the same one.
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
// A known code only asks for the count. For a new one look up brand and name, the database has no reliable
// composition.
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
// Composition from the label. Anything ambiguous stays empty: several numbers for one substance, or a missing unit.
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
      // Only up to the next substance on the line.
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
    // A table with % of the reference intake wins over the compound's name.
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
// Where the English and Czech readings disagree, the field stays empty.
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
