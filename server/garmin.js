// Garmin Personal API: exchange the key for a token, download data and convert them for the app.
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
    // The token comes as plain text, JSON is accepted just in case.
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

// All objects in the reply, however nested.
function* objects(v) {
  if (Array.isArray(v)) for (const x of v) yield* objects(x);
  else if (v && typeof v === 'object') {
    yield v;
    for (const x of Object.values(v)) yield* objects(x);
  }
}
// First positive number under any of the names, also in nested objects.
function pick(o, names) {
  for (const n of names) for (const x of objects(o)) if (typeof x[n] === 'number' && x[n] > 0) return x[n];
  return 0;
}
const dayRows = (v) => [...objects(v)].filter((o) => isDay(o.calendarDate));

const whole = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : undefined),
  tenth = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : undefined);
// Only filled values, so empty ones aren't saved.
const tidy = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ''));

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
      ...tidy({
        km: o.distance > 0 ? Math.round(o.distance / 10) / 100 : undefined,
        asc: whole(o.elevationGain) || undefined,
        kmh: tenth(o.averageSpeed * 3.6),
        cad: whole(o.averageRunningCadenceInStepsPerMinute || o.averageBikingCadenceInRevPerMinute) || undefined,
        watt: whole(o.avgPower) || undefined,
        te: tenth(o.aerobicTrainingEffect),
        ate: tenth(o.anaerobicTrainingEffect),
        load: whole(o.activityTrainingLoad) || undefined,
        vo2: tenth(o.vO2MaxValue),
      }),
    }));
}

const minutes = (sec) => (typeof sec === 'number' && sec > 0 ? Math.round(sec / 60) : undefined),
  // Local time comes as milliseconds with the time zone already included, or as text with a date where reading the
  // hours is enough.
  clock = (v) =>
    typeof v === 'number' && v > 0
      ? new Date(v).toISOString().slice(11, 16)
      : (String(v || '').match(/T(\d\d:\d\d)/) || [])[1];
function readWellness(sleep, hrv, daily, vo2) {
  const out = {},
    day = (o) => (out[o.calendarDate.slice(0, 10)] ??= { sleep: '', hrv: 0, rhr: 0 });
  for (const o of dayRows(sleep)) {
    const m = Math.round(pick(o, ['sleepTimeSeconds', 'totalSleepSeconds', 'totalSleepTimeInSeconds']) / 60);
    if (!m) continue;
    Object.assign(
      day(o),
      { sleep: `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` },
      tidy({
        slm: m,
        deep: minutes(o.deepSleepSeconds),
        light: minutes(o.lightSleepSeconds),
        rem: minutes(o.remSleepSeconds),
        awake: minutes(o.awakeSleepSeconds),
        nap: minutes(o.napTimeSeconds),
        score: whole(o.sleepScores?.overall?.value) || undefined,
        from: clock(o.sleepStartTimestampLocal),
        to: clock(o.sleepEndTimestampLocal),
        slstress: whole(o.avgSleepStress),
      }),
    );
  }
  for (const o of dayRows(hrv)) {
    const h = pick(o, ['lastNightAvg']);
    if (h)
      Object.assign(
        day(o),
        { hrv: Math.round(h) },
        tidy({
          hrvw: whole(o.weeklyAvg) || undefined,
          hrvs: ['POOR', 'LOW', 'UNBALANCED', 'BALANCED'].includes(o.status) ? o.status : undefined,
          hrvlo: whole(o.baseline?.balancedLow) || undefined,
          hrvhi: whole(o.baseline?.balancedUpper) || undefined,
        }),
      );
  }
  for (const o of dayRows(daily)) {
    const c = o.calories || {},
      h = o.heartRate || {},
      m = o.movement || {},
      b = o.bodyBattery || {},
      total = c.burnedTotal || pick(o, ['totalKilocalories']),
      rhr = h.restingValue || pick(o, ['restingHeartRate']);
    const v = tidy({
      active: whole(c.burnedActive ?? (pick(o, ['activeKilocalories']) || undefined)) || undefined,
      total: total >= 800 ? Math.round(total) : undefined,
      rhr: rhr ? Math.round(rhr) : undefined,
      hmin: whole(h.minValue) || undefined,
      hmax: whole(h.maxValue) || undefined,
      steps: whole(m.steps?.value),
      floors: whole(m.floorsAscended?.value),
      imod: whole(o.intensityMinutes?.moderate),
      ivig: whole(o.intensityMinutes?.vigorous),
      stress: whole(o.stress?.avgLevel) || undefined,
      bbmax: whole(b.maxValue) || undefined,
      bbmin: whole(b.minValue),
      resp: tenth(o.respiration?.avgValue),
      spo2: whole(o.pulseOx?.avgValue) || undefined,
      water: whole(o.hydration?.consumedInFractionalMl) || undefined,
    });
    if (Object.keys(v).length) Object.assign(day(o), v);
  }
  for (const o of [...objects(vo2)].filter((o) => isDay(o.generic?.calendarDate))) {
    const x = tenth(o.generic.vo2MaxPreciseValue || o.generic.vo2MaxValue);
    if (x) day(o.generic).vo2 = x;
  }
  return out;
}

const bodyRow = (o) => ({
  date: o.calendarDate.slice(0, 10),
  w: Math.round((o.weight > 1000 ? o.weight / 1000 : o.weight) * 10) / 10,
  bf: o.bodyFat >= 5 && o.bodyFat <= 60 ? Math.round(o.bodyFat * 10) / 10 : null,
});
// Last weigh-in. Garmin sends weight in grams.
function readBody(v) {
  const l = [...objects(v)]
    .filter((o) => isDay(o.calendarDate) && typeof o.weight === 'number' && o.weight > 0)
    .sort((a, b) => (a.calendarDate < b.calendarDate ? 1 : -1))
    .map(bodyRow)
    .filter((o) => o.w >= 30 && o.w <= 200);
  return l[0] || null;
}

// The date can be text, an array [year, month, day] or wrapped in an object.
function dayOf(v) {
  if (isDay(v)) return v.slice(0, 10);
  if (Array.isArray(v) && v.length >= 3)
    return dayOf(
      v
        .slice(0, 3)
        .map((x) => String(x).padStart(2, '0'))
        .join('-'),
    );
  if (v && typeof v === 'object')
    return v.year
      ? dayOf([v.year, v.monthValue || v.month, v.dayOfMonth || v.day])
      : dayOf(v.localDate) || dayOf(v.date);
  return '';
}
function readCycle(v, today) {
  const seen = new Map();
  for (const o of objects(v)) {
    const date = dayOf(o.startDate || o.cycleStartDate);
    if (!date || date > today || o.predictedCycle || o.predicted || o.pregnancyCycle || !('periodLength' in o))
      continue;
    const n = Number(o.periodLength),
      [y, m, d] = date.split('-').map(Number);
    seen.set(date, { date, end: n > 0 && n < 15 ? iso(new Date(y, m - 1, d + n - 1)) : null });
  }
  return [...seen.values()];
}

// back: how many days ago the period ends. A whole year is made of twelve such pieces.
async function sync(token, back = 0) {
  const h = { Accept: 'application/json', Authorization: `Bearer ${token}` },
    now = new Date(new Date().setDate(new Date().getDate() - back)),
    to = iso(now),
    from = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - DAYS));
  const missing = [],
    codes = {};
  // One unavailable part must not fail the whole load, but must be visible.
  const part = async (name, path) => {
    try {
      const t = await call(path, h);
      return t.trim() ? JSON.parse(t) : null;
    } catch (e) {
      if (e.code === 'rate_limited' || e.code === 'server_unavailable') throw e;
      if (name) missing.push(name);
      codes[name] = e.detail || e.message;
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
    o = await part('', `/metrics-service/metrics/maxmet/daily/${from}/${to}`),
    w = await part('váha', `/weight-service/weight/range/${from}/${to}?includeAll=true`);
  let sleep = s;
  // The period summary can be empty or refused. Then recent nights are fetched one by one.
  if (!back && !Object.values(readWellness(s)).length) {
    codes.sleep = s == null ? codes['spánek'] || 'empty' : dayRows(s).length ? 'unread' : 'no_rows';
    const l = [];
    for (let i = 0; i < 14; i++) {
      const k = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)),
        x = await part('', `/sleep-service/sleep/dailySleep?date=${k}`);
      if (x) l.push(x);
    }
    const n = Object.values(readWellness(l)).length;
    codes.sleep += n ? '_days_ok' : l.length ? '_days_unread' : '_days_' + (codes[''] || 'empty');
    if (n) {
      sleep = l;
      if (missing.includes('spánek')) missing.splice(missing.indexOf('spánek'), 1);
    }
  } else {
    codes.sleep = 'ok';
    // The last night can appear in the summary later than in the daily view.
    if (!back && !readWellness(s)[to]?.slm) {
      const x = await part('', `/sleep-service/sleep/dailySleep?date=${to}`);
      if (x) sleep = [s, x];
    }
  }
  return {
    sleepCode: codes.sleep,
    acts: readActivities(a),
    well: readWellness(sleep, v, d, o),
    cycle: readCycle(c, to),
    body: readBody(w),
    missing,
    at: Date.now(),
  };
}

// Starts that Garmin only estimated and the user hasn't confirmed. They don't belong in the records.
const readGuess = (v, today) =>
  [...objects(v)]
    .filter((o) => (o.predictedCycle || o.predicted) && !o.pregnancyCycle)
    .map((o) => dayOf(o.startDate || o.cycleStartDate))
    .filter((d) => d && d <= today);

// Cycle starts a year back: always ask for the day before the last known start, so none is skipped. An estimate or an
// empty reply doesn't end the search, real records may follow.
async function cycles(token, today) {
  const h = { Accept: 'application/json', Authorization: `Bearer ${token}` },
    out = [],
    guess = new Set();
  let k = today;
  for (let i = 0; i < 50 && gap(k, today) <= 366; i++) {
    const t = await call(`/periodichealth-service/menstrualcycle/summary/${k}`, h),
      v = t.trim() ? JSON.parse(t) : null,
      g = readGuess(v, k),
      l = readCycle(v, k).filter((c) => !g.includes(c.date)),
      from = [...g, ...l.map((c) => c.date)].sort()[0],
      [y, m, d] = (from || k).split('-').map(Number);
    out.push(...l);
    g.forEach((x) => guess.add(x));
    k = iso(new Date(y, m - 1, d - (from ? 1 : 10)));
  }
  return { list: out, guess: [...guess].sort() };
}
const gap = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

module.exports = { cycles, sync, getToken, GarminError, readActivities, readWellness, readCycle };
