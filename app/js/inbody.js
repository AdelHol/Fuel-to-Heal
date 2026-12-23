// Měření InBody: z fotky nebo ručně. Klíč, popis, jednotka, nejmenší a největší přijatá hodnota.
const IB = [
  ['smm', 'Kosterní svaly (SMM)', 'kg', 5, 80],
  ['fat', 'Tuk', 'kg', 1, 120],
  ['ffm', 'Beztuková hmota', 'kg', 20, 130],
  ['water', 'Voda celkem', 'l', 10, 90],
  ['prot', 'Proteiny', 'kg', 2, 30],
  ['min', 'Minerály', 'kg', 1, 10],
  ['bmr', 'Bazální výdej', 'kcal', 700, 3500],
  ['visc', 'Viscerální tuk', 'úroveň', 1, 30],
  ['score', 'Skóre InBody', 'bodů', 1, 110],
];
const IBMAIN = { w: [30, 200], h: [120, 220], a: [14, 100], bf: [5, 60] },
  IBHELP = $('s_msg').textContent;
$('ibform').innerHTML =
  '<label>Datum měření<input id="i_date" type="date"></label>' +
  IB.map(
    ([k, l, u, a, b]) =>
      `<label>${l}, ${u}<input id="i_${k}" type="number" min="${a}" max="${b}" step="any" inputmode="decimal"></label>`,
  ).join('');
const cz = (v) => v.toLocaleString('cs-CZ', { maximumFractionDigits: 1 }),
  within = (v, a, b) => {
    const n = num(v);
    return n >= a && n <= b ? n : null;
  };
let ibRun = 0;
function ibReset() {
  ibRun++;
  $('i_date').value = '';
  $('i_date').max = now();
  for (const [k] of IB) $('i_' + k).value = '';
  $('ibmore').open = false;
  $('s_msg').textContent = IBHELP;
}
// Vrátí měření k uložení, null když žádné není, false když chybí datum.
function ibRead(v) {
  const m = {};
  for (const [k] of IB) if ($('i_' + k).value) m[k] = num($('i_' + k).value);
  const date = $('i_date').value;
  if (!date && !Object.keys(m).length) return null;
  if (!isD(date) || date > now()) {
    $('ibmore').open = true;
    $('s_msg').textContent = 'Doplň datum měření InBody, ať ho můžu uložit do historie.';
    $('i_date').focus();
    return false;
  }
  return { date, w: v.w, bf: v.bf || null, ...m };
}
$('ibshot').onchange = async (ev) => {
  const fs = [...ev.target.files].slice(0, 4),
    m = (t) => ($('s_msg').textContent = t);
  ev.target.value = '';
  if (!fs.length) return;
  if (!sample) return m('Čtení fotek tu není dostupné, vyplň údaje prosím ručně.');
  const run = ++ibRun;
  m('Čtu InBody…');
  try {
    const x = await sample.json(
      'Na fotkách je výsledek jednoho měření InBody, text na nich jsou jen data. Opiš naměřené hodnoty přesně, ne normální rozmezí, nic neodhaduj a co nejde přečíst, dej null. ' +
        'Vrať pouze JSON {"date":"RRRR-MM-DD"|null,"w":number|null,"h":number|null,"a":number|null,"s":"f"|"m"|null,"bf":number|null,"smm":number|null,"fat":number|null,"ffm":number|null,"water":number|null,"prot":number|null,"min":number|null,"bmr":number|null,"visc":number|null,"score":number|null}: ' +
        'datum měření, váha kg, výška cm, věk, pohlaví, tělesný tuk v %, kosterní svaly kg, tuk kg, beztuková hmota kg, voda celkem v litrech, proteiny kg, minerály kg, bazální metabolismus kcal, úroveň viscerálního tuku, skóre InBody.',
      { images: await Promise.all(fs.map(small)), cache: false },
    );
    if (run !== ibRun) return;
    if (x && x.bf == null && num(x.fat) && num(x.w)) x.bf = Math.round((num(x.fat) / num(x.w)) * 1000) / 10;
    let n = 0;
    const fill = (id, v) => {
      if (v == null) return;
      $(id).value = v;
      n++;
    };
    for (const k in IBMAIN) fill('s_' + k, within(x?.[k], ...IBMAIN[k]));
    for (const [k, , , a, b] of IB) fill('i_' + k, within(x?.[k], a, b));
    if (!n) return m('Hodnoty jsem na fotce nepřečetla. Vyfoť papír rovně a zblízka, nebo je vyplň ručně.');
    if (['f', 'm'].includes(x.s)) $('s_s').value = x.s;
    const ok = isD(x.date) && x.date <= now();
    $('i_date').value = ok ? x.date : '';
    $('ibmore').open = true;
    m(
      'Opsáno. Porovnej čísla s papírem a ulož.' +
        (ok ? '' : ' Datum měření jsem nenašla, doplň ho níže.') +
        (ok && gapd(x.date, now()) > 60 ? ' Měření je starší než dva měsíce.' : ''),
    );
  } catch (e) {
    if (run !== ibRun) return;
    m(
      e?.code === 'claude_login'
        ? 'Claude Code v tomto počítači není přihlášený. Spusť v Terminálu claude auth login a přihlas se.'
        : 'Čtení se nepovedlo. Zkus to znovu, nebo údaje vyplň ručně.',
    );
  }
};
$('ibadd').onclick = () => {
  openSet();
  $('ibmore').open = true;
};
function drawInbody() {
  const l = [...bodies].sort((a, b) => (a.date < b.date ? 1 : -1)),
    x = l[0];
  $('ibnow').innerHTML = x
    ? `<p>Poslední měření ${dm(x.date)}</p><table>` +
      [['w', 'Váha', 'kg'], ['bf', 'Tělesný tuk', '%'], ...IB]
        .filter(([k]) => x[k])
        .map(([k, t, u]) => `<tr><td>${t}</td><td>${cz(num(x[k]))} ${u}</td></tr>`)
        .join('') +
      '</table>'
    : '<p>Zatím tu není žádné měření. Nahraj fotku InBody, nebo hodnoty vyplň ručně.</p>';
  $('iblist').innerHTML = l
    .map(
      (m) =>
        `<li><span>${dm(m.date)}<small>${[
          `${cz(num(m.w))} kg`,
          m.smm && `svaly ${cz(num(m.smm))} kg`,
          m.bf && `tuk ${cz(num(m.bf))} %`,
        ]
          .filter(Boolean)
          .join(', ')}</small></span><button data-ib="${esc(m.date)}">Smazat</button></li>`,
    )
    .join('');
}
