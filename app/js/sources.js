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
(async () => {
  sample = await claude.use('sample');
})().catch(() => {});
(async () => {
  const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]);
  const id = u && (await u.id());
  if (!d || !id) throw 0;
  db = d;
  root = 'data/users/' + id;
  const bad = () => say('Uložená data se nepodařilo načíst. Obnov stránku.');
  db.doc(col('settings') + '/main').onSnapshot((s) => {
    if (!s.exists && s.metadata?.fromCache) return;
    set = s.exists ? { ...s.data() } : null;
    setKnown = true;
    draw();
  }, bad);
  const from = shift(now(), -60),
    sub = (n, f) =>
      db
        .collection(col(n))
        .where('date', '>=', from)
        .onSnapshot((s) => {
          f(s.docs.map((x) => ({ ...x.data(), id: x.id })));
          draw();
        }, bad);
  db.collection(col('foods')).onSnapshot((s) => {
    mine = s.docs.map((x) => {
      const d = x.data();
      return { ...d, k: fold(d.name || '') };
    });
  }, bad);
  sub('meals', (v) => (meals = v));
  db.collection(col('cycle')).onSnapshot((s) => {
    cyc = s.docs.map((x) => x.data()).filter((x) => isD(x.date));
    cyKnown = true;
    draw();
  }, bad);
  db.doc(col('settings') + '/cycle').onSnapshot((s) => {
    hc = !!(s.exists && s.data().hc);
    draw();
  }, bad);
  sub('plans', (v) => (plans = v.filter((p) => T[p.g])));
  sub('pain', (v) => (pains = v));
  sub('weather', (v) => (wx = Object.fromEntries(v.map((x) => [x.date, x]))));
})().catch(() => {
  setKnown = true;
  say('Ukládání tu není dostupné. Otevři stránku přihlášená na claude.ai.');
  draw();
});
(async () => {
  const m = await claude.use('mcp');
  if (!m) throw 0;
  const S = 'Running Workout',
    fail = () => {
      if (!acts.length)
        $('garmin').textContent =
          'Garmin se nenačetl. Povol stránce konektor Running Workout, nebo trénink přidej ručně níže.';
    };
  m.watchTool(
    S,
    'list_activities',
    { startDate: shift(now(), -30), limit: 100 },
    (e) => {
      if (e.type !== 'data') return fail();
      acts = pActs(txt(e.result));
      live = true;
      const at = e.result?.cache?.storedAt;
      $('garmin').textContent =
        'Z Garminu, načteno ' +
        new Date(at || Date.now()).toLocaleString('cs-CZ', {
          day: 'numeric',
          month: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }) +
        '.';
      draw();
    },
    { refetchInterval: 9e5 },
  );
  m.watchTool(S, 'get_wellness_summary', { days: 30 }, (e) => {
    if (e.type === 'data') {
      well = pWell(txt(e.result));
      draw();
    }
  });
})().catch(() => ($('garmin').textContent = 'Garmin tu není dostupný. Trénink přidej ručně níže.'));
