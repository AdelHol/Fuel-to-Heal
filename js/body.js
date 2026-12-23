// Avatar a motiv pro obrázek na Dnes i pro simulaci. Kreslí se jen při změně výběru.
let lookDrawn = '';
function drawLook() {
  const key = [look.av, look.sc].join();
  if (key === lookDrawn) return;
  lookDrawn = key;
  $('avs').innerHTML = AVATARS.map(
    (v, i) =>
      `<button data-av="${i}" aria-pressed="${i === (look.av || 0)}"><svg viewBox="-14 -6 48 58" width="58" height="70" shape-rendering="crispEdges" aria-hidden="true">${person(i, 0, 'stand', 4)}</svg>${v.name}</button>`,
  ).join('');
  $('scs').innerHTML = [...SCENES.map((s) => s.name), 'Střídat']
    .map((n, i) => {
      const v = SCENES[i] ? i : null;
      return `<button data-look="${v ?? ''}" aria-pressed="${v === (SCENES[look.sc] ? look.sc : null)}">${n}</button>`;
    })
    .join('');
}
$('look').onclick = async (ev) => {
  const b = ev.target.closest('button');
  if (!b || !db) return;
  if (b.dataset.av) await put('settings', 'look', { sc: null, ...look, av: +b.dataset.av });
  else if (b.dataset.look != null)
    await put('settings', 'look', { av: 0, ...look, sc: b.dataset.look === '' ? null : +b.dataset.look });
  else if (b.id === 'trylook') {
    show('dnes');
    $('simopen').click();
  }
};
function drawBody() {
  drawLook();
  // Muži cyklus nemají. Bez Garminu jim v poslední části nic nezbývá, tak se skryje.
  const man = set?.s === 'm',
    empty = man && document.documentElement.classList.contains('phone') && !garminAt;
  document.body.classList.toggle('man', man);
  document.querySelector('[data-b=garmin]').hidden = empty;
  if (empty && btab === 'garmin') btab = 'hand';
  for (const x of ['hand', 'inbody', 'garmin']) $('b_' + x).hidden = x !== btab;
  document.querySelectorAll('[data-b]').forEach((b) => b.setAttribute('aria-selected', b.dataset.b === btab));
  $('gbody').innerHTML = garminBody
    ? `<p>Váha z Garminu <b>${cz(garminBody.w)} kg</b>${garminBody.bf ? `, tuk ${cz(garminBody.bf)} %` : ''}, ${dm(garminBody.date)}</p><button id="guse">Použít pro výpočet cíle</button>`
    : window.claude?.local && live
      ? '<p class="note">Váhu Garmin za posledních 30 dní neposlal.</p>'
      : '';
  drawRec();
  const pn = pains.find((p) => p.date === day);
  $('painmsg').innerHTML = pn
    ? `Uloženo: ${num(pn.v)} z 10${pn.where ? ', ' + own(pn.where) : ''}.${pn.v > 5 ? ' Tohle místo dnes nezatěžuj a ozvi se fyzioterapii.' : pn.v > 2 ? ' Zátěž nepřidávej a zkontroluj, jestli je zítra ráno líp.' : ''}`
    : '';
  drawCycle();
}
let cyGuess = [];
function drawCycle() {
  const a = [...cyc].sort((x, y) => (x.date < y.date ? 1 : -1)),
    last = a.find((x) => x.date <= now()),
    n = last ? gapd(last.date, now()) + 1 : 0,
    ls = a
      .slice(0, -1)
      .map((x, i) => ({ from: a[i + 1].date, n: gapd(a[i + 1].date, x.date) }))
      .slice(0, 8),
    ok = ls.slice(0, 6).filter((x) => x.n >= 15 && x.n <= 60),
    avg = ok.length > 1 ? Math.round(ok.reduce((s, x) => s + x.n, 0) / ok.length) : 0;
  const bl = last?.end ? gapd(last.date, last.end) + 1 : 0,
    sp = Math.min(60, Math.max(avg || 28, n)),
    sz = Math.min(21, ((2 * Math.PI * 122) / sp) * 0.78);
  $('ring').innerHTML =
    [...Array(sp)]
      .map(
        (_, i) =>
          `<rect x="${150 - sz / 2}" y="${28 - sz / 2}" width="${sz}" height="${sz}" transform="rotate(${(i / sp) * 360} 150 150)" fill="${!last || i >= n ? 'var(--track)' : i < bl ? 'var(--p)' : i === n - 1 ? 'var(--c)' : 'var(--oldp)'}"/>`,
      )
      .join('') +
    `<g text-anchor="middle" fill="var(--ink)" font-family="Courier Prime,Courier New,monospace" font-size="18"><text x="150" y="166" font-size="${last ? 64 : 24}">${last ? n + '.' : 'Bez záznamu'}</text>${last ? '<text x="150" y="194">den cyklu</text>' : ''}</g>`;
  $('ring').setAttribute('aria-label', last ? n + '. den cyklu' : 'Zatím bez záznamu');
  const len = (x) => `<b style="white-space:nowrap">${x} ${dny(x)}</b>`;
  $('cyfacts').innerHTML = last
    ? `<span>Od začátku poslední menstruace (${dm(last.date)})</span> ${len(n - 1)}<br><span>Poslední celý cyklus</span> ${ls.length ? len(ls[0].n) : '<span>zatím neznám, potřebuju dva začátky</span>'}`
    : '';
  $('cymsg').textContent = !last
    ? 'Zapiš začátek poslední menstruace. Pravidelný cyklus je u RED-S jedním z hlavních znaků, že tělo má dost energie.'
    : hc
      ? 'Při hormonální antikoncepci krvácení neukazuje, jestli má tělo dost energie. Sleduj hlavně pokrytí výdeje a regeneraci.'
      : n > 90
        ? 'Od posledního zapsaného začátku uběhly víc než tři měsíce. Pokud menstruace opravdu nepřišla, objednej se ke gynekoložce nebo sportovní lékařce. U RED-S je to jeden z hlavních varovných signálů.'
        : n > 36
          ? 'Cyklus je delší než 35 dní. Důvodů může být víc, jedním z nich je málo energie. Pokud se to opakuje, řekni to lékařce.'
          : ls.length && ls[0].n > 35
            ? 'Poslední cyklus trval ' +
              ls[0].n +
              ' dní, tedy déle než obvyklých 21 až 35. Pokud se to opakuje, řekni to lékařce.'
            : avg
              ? `Tvůj průměr je ${avg} ${dny(avg)}.`
              : 'Po druhém zapsaném začátku ukážu délku cyklu.';
  $('lens').innerHTML =
    ls
      .map(
        (x) =>
          `<div class="len"><span>${dm(x.from)}</span><div><i style="width:${Math.min(100, (x.n / 60) * 100)}%"></i></div><b>${x.n} ${dny(x.n)}</b></div>`,
      )
      .join('') +
    (ls.length
      ? '<p class="note">Zvýrazněný pás je obvyklá délka 21 až 35 dní.</p>'
      : '<p class="note">Délka se ukáže po dvou zapsaných začátcích.</p>');
  $('cyl').innerHTML =
    a
      .slice(0, 12)
      .map(
        (x) =>
          `<li><span>${dm(x.date)}${x.end ? ' až ' + dm(x.end) : ''}</span><button data-cd="${esc(x.date)}" aria-label="Smazat ${dm(x.date)}">Smazat</button></li>`,
      )
      .join('') || '<li><span>Zatím nic zapsaného.</span></li>';
  // Dlouhá mezera bývá zapomenutý zápis. Datum se nedoplňuje samo, i odhad z Garminu musí potvrdit uživatelka.
  const i = a.findIndex((x, i) => a[i + 1] && gapd(a[i + 1].date, x.date) > 45),
    g = i < 0 ? '' : cyGuess.filter((d) => gapd(a[i + 1].date, d) > 14 && gapd(d, a[i].date) > 14).map(dm)[0];
  $('cygap').innerHTML =
    i < 0 || hc
      ? ''
      : `<span>Mezi ${dm(a[i + 1].date)} a ${dm(a[i].date)} chybí zápis.</span> ${g ? `<span>Garmin tam má jen nepotvrzený odhad začátku ${g}.</span> ` : ''}<span>Jestli menstruace přišla, doplň tady její začátek.</span>`;
  $('cyhc').checked = hc;
}
async function addCy(date, end) {
  if (!isD(date) || date > now()) return false;
  const e = isD(end) && end >= date && gapd(date, end) < 15 ? end : null;
  return put('cycle', date, { date, end: e });
}
$('cytoday').onclick = async () => {
  const d = now();
  if (cyc.some((x) => x.date === d)) return toast('Dnešek už je zapsaný.');
  if (await addCy(d)) toast('Začátek menstruace zapsán.', () => del('cycle', d));
};
$('cyf').onsubmit = async (ev) => {
  ev.preventDefault();
  $('cyerr').textContent = '';
  const a = $('cya').value,
    b = $('cyb').value;
  if (b && (b < a || gapd(a, b) > 14))
    return ($('cyerr').textContent = 'Konec musí být po začátku, nejvýš o dva týdny.');
  if (a > now()) return ($('cyerr').textContent = 'Začátek nemůže být v budoucnu.');
  if (await addCy(a, b)) {
    $('cyf').reset();
    toast('Uloženo.');
  }
};
$('cyhc').onchange = () => put('settings', 'cycle', { hc: $('cyhc').checked });
$('cyshot').onchange = async (ev) => {
  const fs = [...ev.target.files].slice(0, 6),
    m = (t) => ($('cystat').textContent = t);
  ev.target.value = '';
  if (!fs.length) return;
  if (!cyKnown) return m('Záznamy se ještě načítají, zkus to za chvíli.');
  if (!sample) return m('Čtení snímků tu není dostupné, zapiš data ručně.');
  m('Čtu snímek…');
  try {
    const r = await sample.json(
      `Na snímcích je sledování menstruačního cyklu z Garmin Connect. Dnes je ${now()}. Vypiš všechny skutečně zaznamenané menstruace, předpovědi budoucích vynech. Rok doplň jen tehdy, když ze snímku a dnešního data jednoznačně plyne. Vrať pouze JSON pole [{"start":"RRRR-MM-DD","end":"RRRR-MM-DD"|null}]. Co nejde přečíst, vynech a nic neodhaduj.`,
      { images: await Promise.all(fs.map(small)), cache: false },
    );
    const ids = [];
    for (const x of Array.isArray(r) ? r : []) {
      if (
        !isD(x?.start) ||
        cyc.some((c) => Math.abs(gapd(c.date, x.start)) < 4) ||
        ids.some((d) => Math.abs(gapd(d, x.start)) < 4)
      )
        continue;
      if (await addCy(x.start, x.end)) ids.push(x.start);
    }
    m(
      ids.length
        ? `Přidané začátky: ${ids.sort().map(dm).join(', ')}. Porovnej je prosím s Garminem.`
        : 'Žádný nový začátek jsem na snímku nenašla.',
    );
    if (ids.length)
      toast('Cyklus načten ze snímku.', async () => {
        for (const d of ids) await del('cycle', d);
      });
  } catch (e) {
    m(why(e, 'Snímek se nepodařilo přečíst. Zkus to znovu, nebo data zapiš ručně.'));
  }
};
$('painf').onsubmit = (ev) => {
  ev.preventDefault();
  const v = $('pain').value;
  if (v === '') return;
  put('pain', day, { date: day, v: Math.min(10, num(v)), where: $('where').value.trim() });
};
// Váha z Garminu se do výpočtu cíle dostane jen po klepnutí.
$('gbody').onclick = async (ev) => {
  if (ev.target.id !== 'guse') return;
  const { w, bf } = garminBody;
  if (!set) {
    openSet();
    $('s_w').value = w;
    setDirty = true;
    return;
  }
  if (await put('settings', 'main', { ...set, w, bf: bf || set.bf, r: 0, rd: '' }))
    toast('Váha z Garminu je ve výpočtu cíle.');
};
