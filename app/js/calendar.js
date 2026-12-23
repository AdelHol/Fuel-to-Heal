// Kalendář: naplánovaná kontrolní měření, InBody, tréninky a menstruace po dnech.
const CK = {
  inbody: 'InBody',
  blood: 'Krevní odběr',
  dxa: 'Hustota kostí (DXA)',
  doctor: 'Kontrola u lékařky',
  physio: 'Fyzioterapie',
  other: 'Jiné',
};
const REP = { 0: 'Neopakovat', 1: 'Každý měsíc', 3: 'Každé 3 měsíce', 6: 'Každých 6 měsíců', 12: 'Každý rok' };
let calSel = now(),
  calMon = calSel.slice(0, 7),
  ckNow = null;
const options = (o) =>
  Object.entries(o)
    .map(([k, v]) => `<option value="${k}">${v}</option>`)
    .join('');
$('ck_t').innerHTML = options(CK);
$('ck_r').innerHTML = options(REP);
// Stejný den o n měsíců dál, v kratším měsíci jeho poslední den.
const addMonths = (k, n) => {
  const [y, m, d] = k.split('-').map(Number),
    last = new Date(y, m + n, 0).getDate();
  return key(new Date(y, m - 1 + n, Math.min(d, last)));
};
const signed = (v) => (Math.round(v) > 0 ? '+' : Math.round(v) < 0 ? '−' : '') + nf(Math.abs(v));
// Naplánovaný trénink, který se ještě počítá do celkových kalorií.
const openPlans = (k) => (k < now() ? [] : train(k).pl.filter((p) => !p.hit));
const planText = (p) => `${T[p.g][0]} ${p.min} min, v plánu, asi ${nf(p.use)} kcal`;
const okBal = (b) => b.bal > -50;
// Dnešek ještě neskončil, záporné číslo proto není varování.
const balCls = (b, k) => (b.bal == null ? '' : okBal(b) && !onlyAlcohol(k) ? 'yes' : k === now() ? 'wait' : 'low');
const actText = (a) =>
  `${T[a.g][0]} ${a.min} min` +
  (a.hand ? ', zapsáno ručně' : intensity(a) ? `, ${intensity(a)} intenzita (tep ${a.hr})` : ', intenzita neznámá');
// Tabulka jednoho dne. Den bez zapsaného jídla nemá bilanci, aby nevypadal jako velký schodek.
function balTable(k) {
  if (k > now()) return '';
  const b = balance(k),
    row = (n, v) => `<tr><td>${n}</td><td>${v}</td></tr>`,
    sofar = k === now() ? ' zatím' : '';
  return (
    '<table>' +
    row(
      'Bilance' + sofar,
      b.bal == null
        ? b.logged
          ? 'doplň údaje v Tělo'
          : 'jídlo nezapsané'
        : `<b class="${balCls(b, k)}">${signed(b.bal)} kcal</b>`,
    ) +
    row('Přijaté kalorie' + sofar, b.logged ? nf(b.inn) + ' kcal' : '–') +
    (alcohol(k) ? row('Z toho alkohol', nf(alcohol(k)) + ' kcal') : '') +
    row('Celkové kalorie', b.total ? nf(b.total) + ' kcal' : '–') +
    row(`Aktivní kalorie (${b.actFrom})`, nf(b.act) + ' kcal') +
    (b.garmin ? row('Garmin naměřil celkem' + sofar, nf(b.garmin) + ' kcal') : '') +
    '</table>'
  );
}
function drawBalances(len) {
  const l = [...Array(len)]
    .map((_, i) => `${calMon}-${String(len - i).padStart(2, '0')}`)
    .filter((k) => k <= now())
    .map((k) => ({ k, ...balance(k) }))
    .filter((b) => b.logged || b.done.length);
  $('balall').hidden = l.length <= 7;
  $('ballist').innerHTML =
    l
      .map(
        (b) =>
          `<li><span>${dt(b.k).toLocaleDateString(loc(), { weekday: 'short', day: 'numeric', month: 'numeric' })}<small>přijaté ${b.logged ? nf(b.inn) : '–'}, celkové ${b.total ? nf(b.total) : '–'}, aktivní ${nf(b.act)} kcal${b.done.map((a) => '<br>' + actText(a)).join('')}${openPlans(
            b.k,
          )
            .map((p) => '<br>' + planText(p))
            .join(
              '',
            )}</small></span><button data-cal="${b.k}" class="${balCls(b, b.k)}">${b.bal == null ? 'bez jídla' : signed(b.bal)}</button></li>`,
      )
      .join('') || '<li><span>V tomto měsíci zatím nic není.</span></li>';
}
// Na telefonu je vidět jen posledních sedm dní, zbytek se rozbalí.
$('balall').onclick = () => $('ballist').classList.add('all');
const ckName = (c) => (CK[c.type] || CK.other) + (c.note ? ': ' + c.note : ''),
  ckHtml = (c) => (CK[c.type] || CK.other) + (c.note ? ': ' + own(c.note) : '');
const inPeriod = (k) => cyc.some((c) => k >= c.date && k <= (isD(c.end) ? c.end : c.date));
const ckOpen = () => checks.filter((c) => !c.done).sort((a, b) => (a.date < b.date ? -1 : 1));
function ckWhen(k) {
  const n = gapd(now(), k);
  return n === 0 ? 'dnes' : n === 1 ? 'zítra' : n > 0 ? `za ${n} ${dny(n)}` : 'termín už byl';
}
const ckRow = (c) =>
  `<li><span>${ckHtml(c)}<small>${dm(c.date)}${c.done ? ', hotovo' + (c.res ? ': ' + own(c.res) : '') : ', ' + ckWhen(c.date)}${!c.done && c.rep ? ', ' + REP[c.rep].toLowerCase() : ''}</small></span>${c.done ? '' : `<button data-ckdone="${esc(c.id)}">Hotovo</button>`}<button data-ckdel="${esc(c.id)}" aria-label="Smazat ${esc(ckName(c))}">Smazat</button></li>`;
function drawCalendar() {
  const [y, m] = calMon.split('-').map(Number),
    first = new Date(y, m - 1, 1),
    lead = (first.getDay() + 6) % 7,
    len = new Date(y, m, 0).getDate();
  $('calname').textContent = first.toLocaleDateString(loc(), { month: 'long', year: 'numeric' });
  $('calgrid').innerHTML =
    ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'].map((d) => `<b>${d}</b>`).join('') +
    '<i></i>'.repeat(lead) +
    [...Array(len)]
      .map((_, i) => {
        const k = `${calMon}-${String(i + 1).padStart(2, '0')}`,
          marks = [
            [checks.some((c) => c.date === k && !c.done), 'plan', 'naplánovaná kontrola'],
            [checks.some((c) => c.date === k && c.done) || bodies.some((b) => b.date === k), 'done', 'hotové měření'],
            [acts.some((a) => a.date === k), 'act', 'trénink'],
            [set?.s !== 'm' && inPeriod(k), 'per', 'menstruace'],
          ].filter((x) => x[0]),
          b = k <= now() ? balance(k) : null,
          v = b?.bal == null ? '' : signed(b.bal).replace(/\s/g, '');
        return `<button data-cal="${k}" class="${k === calSel ? 'sel ' : ''}${k === now() ? 'now' : ''}" aria-pressed="${k === calSel}" aria-label="${dm(k)}${v ? ', bilance ' + v + ' kcal' : ''}${marks.map((x) => ', ' + x[2]).join('')}">${i + 1}<small class="${b ? balCls(b, k) : ''}">${v}</small><span>${marks.map((x) => `<em class="${x[1]}"></em>`).join('')}</span></button>`;
      })
      .join('');
  const tr = acts.filter((a) => a.date === calSel),
    ib = bodies.find((b) => b.date === calSel),
    rows = [
      ...checks.filter((c) => c.date === calSel).map(ckRow),
      ib &&
        `<li><span>InBody<small>${[`${cz(num(ib.w))} kg`, ib.smm && `svaly ${cz(num(ib.smm))} kg`, ib.bf && `tuk ${cz(num(ib.bf))} %`].filter(Boolean).join(', ')}</small></span></li>`,
      ...tr.map((a) => `<li><span>${T[a.g][0]}<small>${actText(a).slice(T[a.g][0].length + 1)}</small></span></li>`),
      ...openPlans(calSel).map(
        (p) => `<li><span>${T[p.g][0]}<small>${planText(p).slice(T[p.g][0].length + 1)}</small></span></li>`,
      ),
      set?.s !== 'm' && inPeriod(calSel) && '<li><span>Menstruace</span></li>',
    ].filter(Boolean);
  $('calday').textContent = dt(calSel).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' });
  $('calbal').innerHTML = balTable(calSel);
  drawBalances(len);
  const eatenList = mealList(calSel);
  $('calmeals').innerHTML = eatenList;
  $('calopen').hidden = calSel > now();
  $('calopen').dataset.day = calSel;
  $('callist').innerHTML = rows.join('') || (eatenList ? '' : '<li><span>Na tento den nic není.</span></li>');
  const open = ckOpen();
  $('cknext').innerHTML =
    open.slice(0, 8).map(ckRow).join('') || '<li><span>Zatím žádné naplánované měření.</span></li>';
  const due = open.filter((c) => c.date <= shift(now(), 1));
  $('due').hidden = !due.length;
  $('due').firstElementChild.innerHTML = due.map((c) => `${ckHtml(c)}, ${ckWhen(c.date)}`).join(' · ');
}
function calGo(k) {
  calSel = k;
  calMon = k.slice(0, 7);
  loadSince(calMon + '-01');
  $('ck_d').value = k;
  drawCalendar();
}
$('ck_d').value = calSel;
const calStep = (n) => () => {
  calMon = addMonths(calMon + '-01', n).slice(0, 7);
  loadSince(calMon + '-01');
  drawCalendar();
};
$('calprev').onclick = calStep(-1);
$('calnext').onclick = calStep(1);
$('caltoday').onclick = () => calGo(now());
$('ckf').onsubmit = async (ev) => {
  ev.preventDefault();
  const date = $('ck_d').value;
  if (!isD(date)) return;
  const v = { date, type: $('ck_t').value, note: $('ck_n').value.trim(), rep: num($('ck_r').value), done: false };
  if (await put('checks', uid(), v)) {
    $('ck_n').value = '';
    $('ck_r').value = '0';
    calGo(date);
    toast('Měření je v kalendáři.');
  }
};
function ckFinish(c) {
  ckNow = c;
  $('cd_name').innerHTML = ckHtml(c);
  $('cd_date').max = now();
  $('cd_date').value = c.date > now() ? now() : c.date;
  $('cd_res').value = '';
  $('cd_next').value = c.rep ? addMonths(c.date > now() ? c.date : now(), c.rep) : '';
  $('ckd').showModal();
}
$('cdf').onsubmit = async (ev) => {
  ev.preventDefault();
  const c = ckNow,
    next = $('cd_next').value,
    date = $('cd_date').value;
  if (!isD(date) || date > now()) return;
  if (!(await put('checks', c.id, { ...strip(c), date, done: true, res: $('cd_res').value.trim() }))) return;
  if (isD(next)) await put('checks', uid(), { ...strip(c), date: next });
  $('ckd').close();
};
document.addEventListener('click', async (ev) => {
  const D = ev.target.closest('button')?.dataset;
  if (!D) return;
  if (D.cal) calGo(D.cal);
  const c = checks.find((x) => x.id === (D.ckdone || D.ckdel));
  if (!c) return;
  if (D.ckdone) ckFinish(c);
  else if (await del('checks', c.id)) toast('Smazáno.', () => put('checks', c.id, strip(c)));
});
