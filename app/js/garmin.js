// Garmin přes konektor Running Workout: čtení, stav propojení a poslední uložená data.
const txt = (r) =>
  typeof r?.payload === 'string' ? r.payload : (r?.content || []).map((c) => c.text || '').join('\n');
function pActs(s) {
  const o = [];
  for (const l of s.split('\n')) {
    const m = l.match(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d) — (\S+) — .*?(\d+):(\d\d) min\b(.*)$/);
    if (m)
      o.push({
        date: m[1],
        time: m[2],
        g: grp(m[3]),
        min: Math.max(1, Math.round(+m[4] + m[5] / 60)),
        kcal: +(m[6].match(/(\d+) kcal/)?.[1] || 0),
        hr: +(m[6].match(/avg HR (\d+)/)?.[1] || 0),
        max: +(m[6].match(/max HR (\d+)/)?.[1] || 0),
      });
  }
  return o;
}
function pWell(s) {
  const o = {};
  for (const l of s.split('\n')) {
    const c = l.split('|').map((x) => x.trim());
    if (/^\d{4}-/.test(c[1] || ''))
      o[c[1]] = {
        sleep: c[2].replace(/(\d+)h(\d+)/, '$1 h $2 min'),
        hrv: parseInt(c[7]) || 0,
        rhr: parseInt(c[9]) || 0,
      };
  }
  return o;
}
const GARMIN = 'Running Workout';
let mcp = null,
  garminAt = 0,
  garminErr = '',
  garminBusy = false,
  garminMissing = [],
  savedKey = '';
const GARMIN_ERR = {
  needs_reauth: 'Přihlášení ke Garminu vypršelo. Na claude.ai v Nastavení, Konektory znovu připoj Running Workout.',
  server_not_connected: 'Na claude.ai v Nastavení, Konektory připoj Running Workout a pak to zkus znovu.',
  approval_required: 'Aplikace potřebuje tvoje povolení. Klepni na Připojit Garmin a potvrď ho.',
  not_in_manifest: 'Čtení Garminu je pro tuhle stránku vypnuté. Obnov ji a povol Running Workout, až se zeptá.',
  blocked_by_policy:
    'Čtení Garminu tu není dostupné. Zkontroluj v nastavení konektorů, že má Running Workout povolené nástroje.',
  server_unavailable: 'Garmin teď neodpovídá, zkus to za chvíli.',
  key_missing: 'Vlož klíč z Garmin Connect a klepni na Připojit Garmin.',
  key_invalid: 'Garmin tenhle klíč nepřijal. Zkontroluj, že je celý a neskončila mu platnost.',
  rate_limited: 'Garmin teď omezuje počet dotazů, zkus to za chvíli.',
  offline: 'Aplikace na tomto počítači neběží. Spusť ji znovu.',
  empty: 'Garmin odpověděl, ale za posledních 30 dní neposlal žádný trénink.',
  later: 'Garmin ještě není připojený. Trénink zatím zapisuj ručně v Aktivitě.',
  unsupported: 'Garmin tu číst nejde. Otevři aplikaci přihlášená na claude.ai.',
};
let garminBody = null,
  gCode = '';
// V telefonu data přicházejí samy každou hodinu. Když se zastaví, musí to být vidět, výdej by vyšel nízko.
function phoneGarmin(when) {
  const gone = garminMissing.length ? ` Garmin neposlal: ${garminMissing.join(', ')}.` : '';
  if (gCode === 'key_invalid')
    return 'Klíč ke Garminu přestal platit. Vytvoř nový v Garmin Connect a na GitHubu jím přepiš GARMIN_KEY. Zatím zapisuj tréninky ručně.';
  if (!garminAt) return gCode ? 'Garmin se nepodařilo načíst. ' + (GARMIN_ERR[gCode] || '') : GARMIN_ERR.later;
  return Date.now() - garminAt > 26 * 36e5
    ? `Pozor, Garmin se naposledy načetl ${when}. Novější tréninky dopiš ručně, jinak výdej vyjde nízko.`
    : `Garmin načtený ${when}. Nové tréninky přibývají každou hodinu.${gone}`;
}
function drawGarmin() {
  const when = garminAt
      ? new Date(garminAt).toLocaleString(loc(), {
          day: 'numeric',
          month: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })
      : '',
    text = window.claude?.local?.phone
      ? phoneGarmin(when)
      : garminBusy
        ? 'Načítám Garmin…'
        : live
          ? `Připojeno, načteno ${when}.${garminMissing.length ? ` Garmin neposlal: ${garminMissing.join(', ')}.` : ''}`
          : (when ? `Data uložená ${when}. ` : '') + (garminErr || 'Načítám Garmin…');
  document.querySelectorAll('.gstat').forEach((x) => (x.textContent = text));
  document.querySelectorAll('[data-garmin]').forEach((b) => {
    b.textContent = live ? 'Načíst znovu' : 'Připojit Garmin';
    b.disabled = garminBusy;
  });
}
function garminFail(code) {
  garminErr = GARMIN_ERR[code] || 'Garmin se nepodařilo načíst, zkus to znovu.';
  drawGarmin();
}
// Garmin posílá posledních 30 dní, starší dny pro kalendář zůstávají z uložených dat, nejvýš rok.
const older = (l) => l.filter((a) => a.date < shift(now(), -30) && a.date > shift(now(), -366));
const trimWell = (w) => Object.fromEntries(Object.entries(w).filter(([k]) => k > shift(now(), -366)));
function garminOk(kind, result) {
  const s = txt(result),
    v = result?.data
      ? kind === 'acts'
        ? result.data.map((a) => ({ ...a, g: grp(a.type) }))
        : result.data
      : kind === 'acts'
        ? pActs(s)
        : pWell(s);
  if (result?.missing) garminMissing = result.missing;
  if (result?.body) garminBody = result.body;
  // Prázdná nebo nečitelná odpověď nesmí přepsat uložená data.
  if (!Object.keys(v).length) {
    if (kind === 'acts') garminFail('empty');
    return;
  }
  if (kind === 'acts') acts = [...v, ...older(acts)];
  else well = trimWell({ ...well, ...v });
  if (kind === 'acts') {
    live = true;
    garminErr = '';
    garminAt = result?.cache?.storedAt || Date.now();
  }
  drawGarmin();
  draw();
  garminSave();
}
// Poslední načtená data zůstanou v databázi, aby byla vidět i bez spojení.
function garminSave() {
  const k = JSON.stringify([acts, well, garminBody]);
  if (!db || !live || k === savedKey || !Object.keys(well).length) return;
  savedKey = k;
  db.doc(col('garmin') + '/last')
    .set({ acts, well, body: garminBody, at: Number(new Date(garminAt)) })
    .catch(() => (savedKey = ''));
}
function garminSaved(d) {
  const saved = (d.acts || []).map((a) => ({ ...a, g: a.g || grp(a.type) })).filter((a) => T[a.g]);
  if (window.claude?.local?.phone) {
    gActs = saved;
    well = trimWell(d.well || {});
    garminBody = d.body || null;
    garminAt = d.at || 0;
    gCode = d.err || '';
    garminMissing = d.missing || [];
    cyGuess = d.guess || [];
    document.documentElement.classList.toggle('garmin', garminAt > 0);
    document.querySelector('[data-b=garmin]').textContent = garminAt ? 'Z Garminu' : 'Cyklus';
    drawGarmin();
    return draw();
  }
  well = trimWell({ ...(d.well || {}), ...well });
  if (live) {
    const has = new Set(acts.map((a) => a.date + a.time));
    acts = [...acts, ...older(saved).filter((a) => !has.has(a.date + a.time))];
    return draw();
  }
  acts = saved;
  garminAt = d.at || 0;
  garminBody ??= d.body || null;
  drawGarmin();
  draw();
}
const garminInput = () => ({ startDate: shift(now(), -30), limit: 100 });
// Tlačítko: na rozdíl od sledování na pozadí si volání umí říct o povolení.
async function garminConnect() {
  if (garminBusy) return;
  if (!mcp) return garminFail('unsupported');
  garminBusy = true;
  drawGarmin();
  try {
    await garminSaveKey?.();
    const a = await mcp.callTool(GARMIN, 'list_activities', garminInput());
    garminBusy = false;
    garminOk('acts', a);
    garminOk('well', await mcp.callTool(GARMIN, 'get_wellness_summary', { days: 30 }));
  } catch (e) {
    garminBusy = false;
    if (live) drawGarmin();
    else garminFail(e?.code);
  }
}
document.addEventListener('click', (ev) => {
  if (ev.target.closest('[data-garmin]')) garminConnect();
});
// Pole na klíč má jen vlastní verze, na claude.ai se Garmin připojuje přes Running Workout.
function garminKeyBox() {
  document.querySelector('.gsrc').textContent = 'Tréninky, kalorie, spánek, HRV, klidový tep a cyklus.';
  document
    .querySelector('.gsrc')
    .closest('li')
    .insertAdjacentHTML(
      'beforeend',
      `<div id="gkeybox"><label>Klíč z Garmin Connect<input id="gkey" type="password" autocomplete="off" spellcheck="false" placeholder="Vlož klíč"></label><p class="note"><a href="https://connect.garmin.com/app/settings/personalApiToken" target="_blank" rel="noopener">Vytvořit klíč v Garmin Connect</a>. Uloží se jen v tomto počítači.</p><button type="button" id="gforget" hidden>Odpojit a smazat klíč</button></div>`,
    );
  const saved = (yes) => {
    $('gkey').placeholder = yes ? 'Klíč je uložený, nový ho nahradí' : 'Vlož klíč';
    $('gforget').hidden = !yes;
  };
  claude.local.garmin('GET').then(
    (x) => saved(x.saved),
    () => {},
  );
  $('gforget').onclick = async () => {
    try {
      await claude.local.garmin('DELETE');
      live = false;
      saved(false);
      garminFail('key_missing');
    } catch (e) {
      garminFail(e?.code);
    }
  };
  return async () => {
    const key = $('gkey').value.trim();
    if (!key) return;
    await claude.local.garmin('PUT', { key });
    $('gkey').value = '';
    saved(true);
  };
}
const garminSaveKey = window.claude?.local?.garmin ? garminKeyBox() : null;
(async () => {
  mcp = await claude.use('mcp');
  if (!mcp) throw { code: 'unsupported' };
  const on = (kind) => (e) => {
    if (e.type === 'data') garminOk(kind, e.result);
    else if (kind === 'acts' && !live) garminFail(e.error?.code || e.code);
  };
  mcp.watchTool(GARMIN, 'list_activities', garminInput(), on('acts'), { refetchInterval: 9e5 });
  mcp.watchTool(GARMIN, 'get_wellness_summary', { days: 30 }, on('well'));
})().catch((e) => garminFail(e?.code || 'unsupported'));
