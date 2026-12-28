// Uložená data uživatelky z databáze aplikace.
// Denní záznamy se načtou za posledních 60 dní, starší až když je uživatelka otevře.
let since = shift(now(), -60),
  off = [],
  listen = () => {};
function loadSince(k) {
  if (k >= since) return;
  since = k;
  listen();
}
// Bez Garminu je ručně zapsaný trénink do dneška odcvičený, počítá se tedy i zpětně. Pozdější je plán.
function splitHand() {
  // Záznam z Garminu nahradí jeden ruční zápis stejného sportu v tentýž den, aby se nepočítal dvakrát.
  const free = [...gActs],
    twin = (p) => {
      const i = free.findIndex((a) => a.date === p.date && a.g === p.g);
      return i >= 0 && free.splice(i, 1).length > 0;
    },
    open = handLog.filter((p) => p.date > now() || twin(p));
  acts = [...gActs, ...handLog.filter((p) => !open.includes(p)).map((p) => ({ ...p, kcal: 0, time: '', hand: true }))];
  plans = open;
}
(async () => {
  sample = await claude.use('sample');
  if (!claude.local) return;
  // Vlastní verze má počasí z Open-Meteo a Clauda z tohoto počítače.
  $('wxsrc').innerHTML =
    'Předpověď na 16 dní z <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, bez účtu.';
  $('weather').insertAdjacentHTML(
    'afterend',
    '<p class="note" id="wxom" hidden>Data: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, CC BY 4.0</p>',
  );
  draw();
  // Verze s vlastním přihlášením Clauda nemá, jídlo se v ní hledá, skenuje nebo píše ručně.
  if (claude.local.phone) {
    document.documentElement.classList.add('phone');
    $('planask').innerHTML =
      '<b>Co máš za sebou nebo plánuješ?</b> Započítá se hned do výdeje dne, který máš otevřený.';
    document.querySelector('.gsrc').hidden = true;
    document.querySelector('#links [data-garmin]').hidden = true;
    return;
  }
  $('wxsrc')
    .closest('li')
    .insertAdjacentHTML(
      'afterend',
      `<li><span><b>Claude</b><small>${sample ? 'Nalezen v tomto počítači, musí být přihlášený. Čte fotky, popis jídla a jídelníček z Kalorických tabulek.' : 'V tomto počítači není Claude Code, takže fotky a jídelníček z Kalorických tabulek nejde přečíst.'}</small></span></li>`,
    );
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
  listen = () => {
    off.forEach((f) => typeof f === 'function' && f());
    off = Object.entries({
      meals: (v) => (meals = v),
      plans: (v) => {
        plans = v.filter((p) => T[p.g]);
        if (claude.local?.phone) {
          handLog = plans;
          splitHand();
        }
      },
      pain: (v) => (pains = v),
      vitlog: (v) => (vitlog = v.filter((x) => Array.isArray(x.items))),
      weather: (v) => (wx = Object.fromEntries(v.map((x) => [x.date, x]))),
    }).map(([n, f]) =>
      db
        .collection(col(n))
        .where('date', '>=', since)
        .onSnapshot((s) => {
          f(s.docs.map((x) => ({ ...x.data(), id: x.id })));
          draw();
        }, bad),
    );
  };
  listen();
  db.collection(col('foods')).onSnapshot((s) => {
    mine = s.docs.map((x) => {
      const d = x.data();
      return { ...d, k: fold(d.name || '') };
    });
  }, bad);
  db.collection(col('sets')).onSnapshot((s) => {
    sets = s.docs.map((x) => ({ ...x.data(), id: x.id })).filter((x) => Array.isArray(x.items));
    drawRecent();
  }, bad);
  db.collection(col('vits')).onSnapshot((s) => {
    vits = s.docs.map((x) => ({ ...x.data(), id: x.id })).sort((a, b) => (a.id < b.id ? -1 : 1));
    draw();
  }, bad);
  db.collection(col('checks')).onSnapshot((s) => {
    checks = s.docs.map((x) => ({ ...x.data(), id: x.id })).filter((x) => isD(x.date));
    draw();
  }, bad);
  db.collection(col('body')).onSnapshot((s) => {
    bodies = s.docs.map((x) => x.data()).filter((x) => isD(x.date));
    draw();
  }, bad);
  db.collection(col('cycle')).onSnapshot((s) => {
    cyc = s.docs.map((x) => x.data()).filter((x) => isD(x.date));
    cyKnown = true;
    draw();
  }, bad);
  db.doc(col('settings') + '/cycle').onSnapshot((s) => {
    hc = !!(s.exists && s.data().hc);
    draw();
  }, bad);
  db.doc(col('settings') + '/races').onSnapshot((s) => {
    races = s.exists ? { ...s.data() } : {};
    draw();
  }, bad);
  db.doc(col('settings') + '/look').onSnapshot((s) => {
    look = s.exists ? { ...s.data() } : {};
    if (look.theme || look.mode) setTheme(look.theme, look.mode);
    if (look.lang && setLang(look.lang)) return redraw();
    draw();
  }, bad);
  db.doc(col('garmin') + '/last').onSnapshot(
    (s) => {
      if (s.exists) garminSaved(s.data());
      garminSave();
    },
    () => {},
  );
})().catch(() => {
  setKnown = true;
  say('Ukládání tu není dostupné. Otevři stránku přihlášená na claude.ai.');
  draw();
});
