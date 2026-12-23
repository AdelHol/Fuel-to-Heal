function drawTraining() {
  const tr = train(day);
  $('acts').innerHTML =
    [
      ...tr.done.map((a) =>
        a.hand
          ? `<li><span>${T[a.g][0]}, ${a.min} min<small>zapsáno ručně, asi ${nf(a.use)} kcal</small></span><button data-pd="${esc(a.id)}">Smazat</button></li>`
          : `<li><span>${T[a.g][0]}, ${a.min} min<small>${esc(a.time)}, ${set ? nf(a.use) : a.kcal} kcal${a.whole > a.use + 1 && !a.up ? ` z ${nf(a.whole)} podle Garminu` : ''}${a.up ? `, odhad (Garmin ${a.kcal || 'bez údaje'})` : ''}${actMore(a).length ? `<br><span>${actMore(a).join(' · ')}</span>` : ''}</small></span></li>`,
      ),
      ...tr.pl.map(
        (p) =>
          `<li><span>${T[p.g][0]}, ${p.min} min<small>${p.hit ? 'v plánu, už nahrazeno záznamem z Garminu' : 'v plánu, asi ' + nf(p.use) + ' kcal'}</small></span><button data-pd="${esc(p.id)}">Smazat</button></li>`,
      ),
    ].join('') || '<li><span>Žádná aktivita v tento den.</span></li>';
  const x = wx[day];
  $('wxf').hidden = day < now();
  const om = $('wxom');
  if (om) om.hidden = !x;
  $('weather').textContent = x
    ? `Počasí ${x.place}: ${Math.round(x.min)} až ${Math.round(x.max)} °C, ${x.text}.${x.max >= 24 ? ' V horku přidej pití a sůl.' : x.max <= 2 ? ' V mrazu si na delší trénink venku vezmi víc jídla a teplé pití.' : ''}`
    : '';
}
$('wxf').onsubmit = async (ev) => {
  ev.preventDefault();
  const place = $('city').value.trim(),
    d = day,
    msg = (m) => ($('weather').textContent = m);
  if (!place) return;
  const local = window.claude?.local;
  if (!local && (!sample || !(await sample.limits().catch(() => ({}))).webSearch))
    return msg('Hledání počasí tu není dostupné.');
  $('wxb').disabled = true;
  msg('Hledám předpověď…');
  try {
    const r = local
      ? await local.weather(place, d)
      : await sample.json(
          `Najdi na webu předpověď počasí pro místo ${JSON.stringify(place)} na den ${d}. Vrať pouze JSON {"min":number,"max":number,"text":string}: nejnižší a nejvyšší teplota ve °C a ${inLang()} pár slov o obloze, srážkách a větru. Když předpověď pro tento den nenajdeš, vrať {"text":""}. Nic neodhaduj.`,
          { webSearch: true, cache: false },
        );
    if (r?.miss) return msg('Tohle místo jsem nenašla. Zkontroluj název.');
    const a = parseFloat(r?.min),
      b = parseFloat(r?.max);
    if (!r?.text || !isFinite(a) || !isFinite(b) || a < -45 || b > 50 || a > b)
      msg('Předpověď pro tento den jsem nenašla. Zkus větší město poblízku.');
    else
      await put('weather', d, {
        date: d,
        place: r.place || place,
        min: a,
        max: b,
        text: String(r.text)
          .replace(/[.\s]+$/, '')
          .slice(0, 140),
      });
  } catch (e) {
    msg(
      e?.code === 'rate_limited'
        ? 'Teď je moc požadavků, zkus to za chvíli.'
        : 'Počasí se nepovedlo načíst, zkus to znovu.',
    );
  } finally {
    $('wxb').disabled = false;
  }
};
$('addplan').onclick = async () => {
  const m = num($('pmin').value);
  if (m && (await put('plans', uid(), { date: day, g: $('ptype').value, min: Math.min(600, m) }))) $('pmin').value = '';
};
