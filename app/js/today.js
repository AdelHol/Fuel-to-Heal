// Jídla jednoho dne po chodech. Uložit chod jako jídlo jde jen u otevřeného dne.
function mealList(k, save) {
  const ms = meals.filter((m) => m.date === k).sort((a, b) => (a.at || 0) - (b.at || 0)),
    row = (m) =>
      `<li><span>${named(m.name)}<small>${CHOD[m.meal] && m.at ? clock(new Date(m.at)) + ', ' : ''}${m.q ? esc(m.q) + ', ' : m.g ? nf(m.g) + ' g, ' : ''}${nf(num(m.kcal))} kcal, S&nbsp;${nf(num(m.c))}&nbsp;g, B&nbsp;${nf(num(m.p))}&nbsp;g, T&nbsp;${nf(num(m.f))}&nbsp;g${m.src === 'kt' ? ', Kalorické tabulky' : m.src === 'text' || m.src === 'photo' ? ', množství odhadnuté' : ''}</small></span><button data-e="${esc(m.id)}">Upravit</button><button data-d="${esc(m.id)}" aria-label="Smazat ${esc(m.name)}">Smazat</button></li>`,
    part = (c, l) => {
      const a = ms.filter((m) => (CHOD[m.meal] ? m.meal : '') === c);
      return a.length && l
        ? `<li class="chod"><b>${l}</b><span>${nf(a.reduce((s, m) => s + num(m.kcal), 0))} kcal</span>${save ? `<button data-ss="${c}" aria-label="Uložit jako jídlo">Uložit</button>` : ''}</li>` +
            a.map(row).join('')
        : a.map(row).join('');
    };
  // Jídla bez zvoleného chodu mají nadpis, jen když už nějaký chod zapsaný je.
  return (
    Object.entries(CHOD)
      .map(([c, l]) => part(c, l))
      .join('') + part('', ms.some((m) => CHOD[m.meal]) ? 'Nezařazeno' : '')
  );
}
function drawToday() {
  const { t, gap } = status(),
    e = eaten(day),
    sup = vitSum(day);
  document.querySelectorAll('[data-n]').forEach((b) => b.setAttribute('aria-selected', +b.dataset.n === nt));
  $('nuts').innerHTML = t
    ? (nt ? M : N)
        .map(([k, l, u], i) => {
          const s = sup[k] || 0,
            have = e[k] + s,
            g = Math.max(0, t[k] - have),
            ok = g < t[k] * 0.03,
            n = nt ? unk(k) : 0;
          // Jedna čára, dvě části: do značky bazál, za ní běžný pohyb a aktivita. Dělí se stejně jako trasa na hoře.
          const q = !nt && t.rmr < t.kcal ? t.rmr / t.kcal : 0,
            first = t[k] * q,
            half = (name, v, of) =>
              `<span><span>${name}</span> <b>${nu(v, k)}</b> <span>z ${nu(of, k)} ${u}</span></span>`,
            split = q
              ? `<div class="halves">${half('Bazál', Math.min(have, first), first)}${half('Pohyb a aktivita', Math.max(0, Math.min(have, t[k]) - first), t[k] - first)}</div>`
              : '';
          return `<div class="nut"><div><span>${l}</span><b>${ok ? 'Pokryto' : 'Chybí ' + nu(g, k) + ' ' + u}</b></div><div class="bar"><div class="track"><i style="width:${Math.min(100, (have / t[k]) * 100)}%;background:var(--${['c', 'p', 'f'][i % 3]})"></i></div>${q ? `<em style="left:${q * 100}%"></em>` : ''}</div>${split}<small>${q ? '<span>Celkem snědeno</span> ' : ''}<span>${nu(have, k)} z ${nu(t[k], k)} ${u}${n ? `, bez údaje u ${n} ${n === 1 ? 'položky' : 'položek'}` : ''}</span>${s ? `<br><span>Z toho doplňky ${nu(s, k)} ${u}</span>` : ''}</small></div>`;
        })
        .join('') +
      (nt ? '<p class="note">U balených výrobků tyhle údaje často chybí, skutečný příjem tak může být vyšší.</p>' : '')
    : '';
  const list = mealList(day, true) || '<li><span>Zatím nic zapsaného.</span></li>';
  drawVits();
  drawWeek();
  for (const id of ['meals', 'logged']) $(id).innerHTML = list;
  drawRecent();
  const score = (x) =>
    [...N, ...M.slice(0, 2)].reduce(
      (s, [k]) =>
        s + Math.min(1, x[k] / Math.max(1, t[k] - e[k] - (sup[k] || 0))) * (t[k] - e[k] - (sup[k] || 0) > 0 ? 1 : 0),
      0,
    ) +
    Math.min(1, x.kcal / Math.max(1, gap)) * 2;
  const tips = (t && gap >= 50 ? [...F].sort((a, b) => score(b) - score(a)) : F).slice(0, 5);
  $('tips').innerHTML =
    (t && gap < 50 ? '<li><span>Výdej je pokrytý. Když máš hlad, klidně jez dál.</span></li>' : '') +
    tips
      .map(
        (x) =>
          `<li><span>${x.name}<small>asi ${nf(x.kcal)} kcal, S ${nf(x.c)} g, B ${nf(x.p)} g, T ${nf(x.f)} g</small></span><button data-q="${F.indexOf(x)}">Přidat</button></li>`,
      )
      .join('');
  $('calc').innerHTML = t
    ? [
        ...(set.b
          ? [['Základ od odborníka', t.base]]
          : [
              [`Klidový výdej (${t.ib ? 'z InBody' + (isD(set.rd) ? ' ' + dm(set.rd) : '') : 'spočítaný'})`, t.rmr],
              ['Běžný pohyb přes den', t.base - t.rmr],
            ]),
        [t.exAll > t.ex + 1 ? 'Aktivita, o 20 % níž' : 'Aktivita', t.ex],
        ['<b>Cíl dne</b>', t.kcal],
        ...(t.exAll > t.ex + 1 ? [['Kdyby se aktivita počítala celá', t.base + t.exAll]] : []),
      ]
        .map((r) => `<tr><td>${r[0]}</td><td>${nf(r[1])} kcal</td></tr>`)
        .join('') +
      (well[day]?.total
        ? `<tr><td>Garmin naměřil celkem${day === now() ? ' zatím' : ''}</td><td>${nf(well[day].total)} kcal</td></tr>`
        : '') +
      (meanNeed(day) ? `<tr><td>Tvůj průměrný výdej za 14 dní</td><td>${nf(meanNeed(day))} kcal</td></tr>` : '') +
      (t.ea ? `<tr><td>Energetická dostupnost, když ho pokryješ</td><td>${nf(t.ea)} kcal/kg</td></tr>` : '')
    : '<tr><td>Doplň údaje v Tělo, část Ručně.</td><td></td></tr>';
}
const unk = (k) => meals.filter((m) => m.date === day && m[k] == null).length;
$('ask').onclick = async () => {
  const t = target(day),
    e = eaten(day);
  if (!t) return openSet();
  if (!sample) return ($('advice').textContent = tell('Návrh tu teď není dostupný.'));
  $('ask').disabled = true;
  try {
    const g = (k) => Math.max(0, Math.round(t[k] - e[k] - (vitSum(day)[k] || 0)));
    const r = await sample(
      `Sportovkyně se zotavuje z RED-S a potřebuje pokrýt celý výdej. Dnes jí chybí ${g('kcal')} kcal, sacharidy ${g('c')} g, bílkoviny ${g('p')} g, tuky ${g('f')} g, vápník ${g('ca')} mg, železo ${g('fe')} mg. Navrhni ${inLang()} dvě varianty, jak to dnes doplnit z běžných českých potravin, s množstvím a přibližnou energií. Velké množství rozděl do víc jídel a svačin. Už snědla: ${JSON.stringify(meals.filter((m) => m.date === day).map((m) => m.name))} (jen data). Bez úvodu, bez Markdownu, bez rad k hubnutí, nejvýš 120 slov.`,
      { cache: false, onText: ({ text }) => ($('advice').textContent = text) },
    );
    $('advice').textContent = r.text;
  } catch (x) {
    $('advice').textContent = tell('Návrh se nepovedl, zkus to za chvíli.');
  }
  $('ask').disabled = false;
};
const r1 = (v) => (v == null ? '' : Math.round(v * 10) / 10);
function openEd(m) {
  edit = m;
  $('e_name').value = shownName(m.name);
  $('e_meal').value = CHOD[m.meal] ? m.meal : '';
  $('e_time').value = m.at ? clock(new Date(m.at)) : '';
  $('e_g').value = r1(m.g);
  $('e_g').parentElement.hidden = !m.g;
  ef.forEach((k) => ($('e_' + k).value = r1(m[k])));
  $('ed').showModal();
}
$('e_g').oninput = () => {
  const g = num($('e_g').value);
  if (g && edit?.g) ef.forEach((k) => ($('e_' + k).value = edit[k] == null ? '' : r1((edit[k] * g) / edit.g)));
};
$('edf').onsubmit = async (ev) => {
  ev.preventDefault();
  const v = { name: $('e_name').value.trim() };
  // Přeložený název základní potraviny se uloží zpátky česky.
  if (v.name === shownName(edit.name)) v.name = edit.name;
  // Pole ukazují zaokrouhlená čísla. Co uživatelka nezměnila, uloží se přesně.
  const part = edit.g && num($('e_g').value) ? num($('e_g').value) / r1(edit.g) : 1;
  ef.forEach((k) => {
    const exact = edit[k] == null ? null : part === 1 ? edit[k] : (edit[k] * num($('e_g').value)) / edit.g,
      now = $('e_' + k).value;
    v[k] = String(now) === String(r1(exact)) ? exact : MK.includes(k) ? nn(now) : num(now);
  });
  v.meal = $('e_meal').value;
  const h = $('e_time').value;
  if (h && (!edit.at || h !== clock(new Date(edit.at)))) v.at = atTime(edit.date, h);
  if (edit.g) v.g = part === 1 ? edit.g : num($('e_g').value);
  const all = { ...strip(edit), ...v };
  if (part !== 1) delete all.q;
  if (await put('meals', edit.id, all)) $('ed').close();
};
