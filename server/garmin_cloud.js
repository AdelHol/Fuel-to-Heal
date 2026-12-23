// Garmin do telefonu: běží každou hodinu v GitHub Actions, stáhne data z Garminu a uloží je do účtu v aplikaci.
// Výpis běhu je veřejný, proto se do něj nikdy nepíšou data, e-mail ani obsah odpovědí, jen kód výsledku.
const fs = require('fs'),
  path = require('path'),
  garmin = require('./garmin');
const cfg = fs.readFileSync(process.env.FB_CONFIG || path.join(__dirname, '../cloud/config.js'), 'utf8'),
  field = (k) => cfg.match(new RegExp(k + `: ?['"]([^'"]+)['"]`))[1],
  AUTH = process.env.AUTH_BASE || 'https://identitytoolkit.googleapis.com',
  STORE = process.env.STORE_BASE || 'https://firestore.googleapis.com',
  DAY = 864e5;
const fail = (code) => Object.assign(new Error(code), { code });

async function http(url, o, bad) {
  const r = await fetch(url, { ...o, redirect: 'error', signal: AbortSignal.timeout(20000) }).catch(() => null);
  if (r?.status === 404) return null;
  if (!r?.ok) throw fail(r && r.status < 500 ? bad : 'server_unavailable');
  return r.json();
}
async function open(email, password) {
  const u = await http(
      `${AUTH}/v1/accounts:signInWithPassword?key=${field('apiKey')}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      },
      'login_refused',
    ),
    base = `${STORE}/v1/projects/${field('projectId')}/databases/(default)/documents/data/users/${u.localId}/lists/`,
    headers = { authorization: 'Bearer ' + u.idToken, 'content-type': 'application/json' },
    value = (d) => JSON.parse(d.fields.j.stringValue);
  return {
    get: async (p) => {
      const d = await http(base + p, { headers }, 'store_refused');
      return d && value(d);
    },
    list: async (p) => {
      const d = await http(base + p + '?pageSize=300', { headers }, 'store_refused');
      return (d?.documents || []).map(value);
    },
    set: (p, v) =>
      http(
        base + p,
        {
          method: 'PATCH',
          headers,
          body: JSON.stringify({
            fields: { j: { stringValue: JSON.stringify(v) }, ...(v.date ? { date: { stringValue: v.date } } : {}) },
          }),
        },
        'store_refused',
      ),
  };
}
// Garmin posílá posledních 30 dní. Starší dny zůstávají, nejvýš rok, a prázdná odpověď nic nepřepíše.
function merge(old, r, now = Date.now()) {
  const from = new Date(now - 30 * DAY).toISOString().slice(0, 10),
    year = new Date(now - 366 * DAY).toISOString().slice(0, 10),
    ok = r.acts.length > 0,
    well = { ...(old?.well || {}) };
  // Nula u HRV a klidového tepu znamená, že údaj chybí, a dřívější hodnotu nesmí smazat.
  for (const [k, v] of Object.entries(r.well))
    well[k] = {
      ...well[k],
      ...Object.fromEntries(Object.entries(v).filter(([n, x]) => x !== '' && !(x === 0 && /^(hrv|rhr)$/.test(n)))),
    };
  const have = new Set(r.acts.map((a) => a.date + a.time)),
    keep = (old?.acts || []).filter((a) => a.date > year && (!ok || a.date < from) && !have.has(a.date + a.time));
  return {
    acts: [...r.acts, ...keep],
    well: Object.fromEntries(Object.entries(well).filter(([k]) => k > year)),
    body: r.body || old?.body || null,
    missing: r.missing,
    at: r.missing.includes('tréninky') ? old?.at || 0 : now,
    err: r.missing.includes('tréninky') ? 'no_activities' : '',
  };
}
async function run(env) {
  const all = [env.GARMIN_KEY, env.APP_EMAIL, env.APP_PASSWORD].map((x) => (x || '').trim());
  if (all.every((x) => !x)) return 'not_set';
  if (all.some((x) => !x)) throw fail('secret_missing');
  const [key, mail] = all,
    store = await open(mail, env.APP_PASSWORD.replace(/[\r\n]+$/, '')),
    old = await store.get('garmin/last');
  let r, token;
  try {
    token = await garmin.getToken(key);
    r = await garmin.sync(token);
  } catch (e) {
    // Aplikace musí ukázat, že Garmin chybí, jinak by výdej bez tréninku vypadal jako celý.
    await store.set('garmin/last', { acts: [], well: {}, at: 0, ...old, err: e.code || 'error' });
    throw e;
  }
  let next = {
    ...merge(old, r),
    full: !!old?.full,
    cycAt: old?.cycAt || 0,
    guess: old?.guess || [],
    seen: old?.seen || [],
  };
  await store.set('garmin/last', next);
  // Napoprvé se stáhne i rok zpátky, po měsících. Když se to nedokončí, zkusí se to při dalším běhu znovu.
  if (!next.full) {
    let past = { acts: [], well: {}, cycle: [] };
    try {
      for (let m = 1; m <= 11; m++) {
        const x = await garmin.sync(token, m * 31);
        past = {
          acts: [...past.acts, ...x.acts],
          well: { ...x.well, ...past.well },
          cycle: [...past.cycle, ...x.cycle],
        };
        await new Promise((ok) => setTimeout(ok, env.PAUSE || 1000));
      }
      next = {
        ...next,
        acts: [...next.acts, ...past.acts.filter((a) => !next.acts.some((b) => b.date + b.time === a.date + a.time))],
        well: { ...past.well, ...next.well },
        full: true,
      };
      r.cycle.push(...past.cycle);
      await store.set('garmin/last', next);
    } catch (e) {
      // Posledních 30 dní už je uložených, starší počkají.
    }
  }
  const known = (await store.list('cycle')).map((c) => c.date);
  // Jednou denně se projdou začátky cyklů za celý rok: měsíční kroky je mohly přeskočit a v Garminu jdou doplnit i zpětně.
  if ((r.cycle.length || known.length) && Date.now() - next.cycAt > (env.CYCLE_EVERY || 20 * 36e5)) {
    try {
      const x = await garmin.cycles(token, new Date().toISOString().slice(0, 10));
      r.cycle.push(...x.list);
      next = { ...next, cycAt: Date.now(), guess: x.guess };
    } catch (e) {
      // Zkusí se to při dalším běhu.
    }
  }
  // Co už se jednou uložilo a v aplikaci bylo smazané, to se nevrací.
  const seen = new Set(next.seen);
  for (const c of r.cycle) {
    if (!seen.has(c.date) && !known.some((d) => Math.abs(new Date(d) - new Date(c.date)) < 4 * DAY)) {
      known.push(c.date);
      await store.set('cycle/' + c.date, c);
    }
    seen.add(c.date);
  }
  await store.set('garmin/last', { ...next, seen: [...seen] });
  return r.missing.includes('tréninky') ? 'no_activities' : 'ok';
}
module.exports = { run, merge };
if (require.main === module)
  run(process.env).then(
    (code) => console.log('Výsledek: ' + code),
    (e) => {
      console.log('Výsledek: ' + (/^[a-z_]+$/.test(e.code || '') ? e.code : 'error'));
      // GitHub posílá e-mail o každém neúspěchu. Hodinový běh proto selže nahlas jen jednou denně, ruční vždycky.
      if (process.env.GITHUB_EVENT_NAME !== 'schedule' || new Date().getUTCHours() === 6) process.exitCode = 1;
    },
  );
