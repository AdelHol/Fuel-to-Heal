// Garmin Personal API: výměna klíče za token, stažení dat a převod na tvar, který čte aplikace.
const BASE = process.env.GARMIN_BASE || 'https://personal.connectapi.garmin.com';
const DAYS = 30;

class GarminError extends Error {
  constructor(code, detail) {
    super(detail || code);
    this.code = code;
  }
}

async function call(path, headers, method = 'GET') {
  let r;
  try {
    r = await fetch(BASE + path, { method, headers, redirect: 'error', signal: AbortSignal.timeout(20000) });
  } catch (e) {
    throw new GarminError('server_unavailable');
  }
  if (r.status === 429) throw new GarminError('rate_limited');
  if (r.status >= 500) throw new GarminError('server_unavailable');
  if (!r.ok) throw new GarminError('http', String(r.status));
  return r.text();
}

async function getToken(key) {
  try {
    const t = (
      await call(
        '/personalapitoken-service/personal-api/personal-api-key/token',
        { Authorization: `ApiKey ${key}` },
        'POST',
      )
    ).trim();
    // Token chodí jako prostý text, pro jistotu se přečte i z JSON.
    if (!t.startsWith('{') && !t.startsWith('"')) return t;
    const j = JSON.parse(t);
    return typeof j === 'string' ? j : j.access_token || j.token;
  } catch (e) {
    throw e.code === 'http' ? new GarminError('key_invalid') : e;
  }
}

const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const isDay = (v) => /^\d{4}-\d\d-\d\d/.test(v || '');

// Všechny objekty v odpovědi, ať je zabalená jakkoli.
function* objects(v) {
  if (Array.isArray(v)) for (const x of v) yield* objects(x);
  else if (v && typeof v === 'object') {
    yield v;
    for (const x of Object.values(v)) yield* objects(x);
  }
}
// První kladné číslo pod některým z názvů, i ve vnořených objektech.
function pick(o, names) {
  for (const n of names) for (const x of objects(o)) if (typeof x[n] === 'number' && x[n] > 0) return x[n];
  return 0;
}
const dayRows = (v) => [...objects(v)].filter((o) => isDay(o.calendarDate));

function readActivities(v) {
  return [...objects(v)]
    .filter((o) => isDay(o.startTimeLocal) && typeof o.duration === 'number')
    .map((o) => ({
      date: o.startTimeLocal.slice(0, 10),
      time: o.startTimeLocal.slice(11, 16),
      type: String(o.activityType?.typeKey || o.activityType || '').toUpperCase(),
      min: Math.max(1, Math.round(o.duration / 60)),
      kcal: Math.round(o.calories || 0),
      hr: Math.round(o.averageHR || o.averageHeartRate || 0),
      max: Math.round(o.maxHR || o.maxHeartRate || 0),
    }));
}

function readWellness(sleep, hrv, daily) {
  const out = {},
    day = (o) => (out[o.calendarDate.slice(0, 10)] ??= { sleep: '', hrv: 0, rhr: 0 });
  for (const o of dayRows(sleep)) {
    const m = Math.round(pick(o, ['sleepTimeSeconds', 'totalSleepSeconds', 'totalSleepTimeInSeconds']) / 60);
    if (m) day(o).sleep = `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
  }
  for (const o of dayRows(hrv)) {
    const h = pick(o, ['lastNightAvg']);
    if (h) day(o).hrv = Math.round(h);
  }
  for (const o of dayRows(daily)) {
    const r = pick(o, ['restingHeartRate', 'resting']),
      k = pick(o, ['totalKilocalories', 'totalCalories', 'total']);
    const act = pick(o, ['activeKilocalories', 'activeCalories', 'active']);
    if (act) day(o).active = Math.round(act);
    if (r) day(o).rhr = Math.round(r);
    if (k >= 800) day(o).total = Math.round(k);
  }
  return out;
}

// Poslední vážení. Garmin posílá váhu v gramech.
function readBody(v) {
  const l = [...objects(v)]
    .filter((o) => isDay(o.calendarDate) && typeof o.weight === 'number' && o.weight > 0)
    .sort((a, b) => (a.calendarDate < b.calendarDate ? 1 : -1))
    .map((o) => ({
      date: o.calendarDate.slice(0, 10),
      w: Math.round((o.weight > 1000 ? o.weight / 1000 : o.weight) * 10) / 10,
      bf: o.bodyFat >= 5 && o.bodyFat <= 60 ? Math.round(o.bodyFat * 10) / 10 : null,
    }))
    .filter((o) => o.w >= 30 && o.w <= 200);
  return l[0] || null;
}

function readCycle(v, today) {
  const seen = new Map();
  for (const o of objects(v)) {
    const start = o.startDate || o.cycleStartDate;
    if (!isDay(start) || start.slice(0, 10) > today || o.predictedCycle || o.predicted || !('periodLength' in o))
      continue;
    const date = start.slice(0, 10),
      n = Number(o.periodLength),
      [y, m, d] = date.split('-').map(Number);
    seen.set(date, { date, end: n > 0 && n < 15 ? iso(new Date(y, m - 1, d + n - 1)) : null });
  }
  return [...seen.values()];
}

async function sync(token) {
  const h = { Accept: 'application/json', Authorization: `Bearer ${token}` },
    now = new Date(),
    to = iso(now),
    from = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - DAYS));
  const missing = [];
  // Jedna nedostupná část nesmí shodit celé načtení, ale musí být vidět.
  const part = async (name, path) => {
    try {
      const t = await call(path, h);
      return t.trim() ? JSON.parse(t) : null;
    } catch (e) {
      if (e.code === 'rate_limited' || e.code === 'server_unavailable') throw e;
      missing.push(name);
      return null;
    }
  };
  const a = await part(
      'tréninky',
      `/activitylist-service/activities/search/activities?start=0&limit=100&startDate=${from}&endDate=${to}`,
    ),
    s = await part('spánek', `/sleep-service/sleep/dailySleepSummariesByDate?startDate=${from}&endDate=${to}`),
    v = await part('HRV', `/hrv-service/hrv/daily/${from}/${to}`),
    d = await part('denní souhrn', `/usersummary-service/v2/dailysummaries?startDate=${from}&endDate=${to}`),
    c = await part('cyklus', `/periodichealth-service/menstrualcycle/summary/${to}`),
    w = await part('váha', `/weight-service/weight/range/${from}/${to}?includeAll=true`);
  return {
    acts: readActivities(a),
    well: readWellness(s, v, d),
    cycle: readCycle(c, to),
    body: readBody(w),
    missing,
    at: Date.now(),
  };
}

module.exports = { sync, getToken, GarminError, readActivities, readWellness, readCycle };
