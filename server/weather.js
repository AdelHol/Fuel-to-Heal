// Forecast from Open-Meteo: free for non-commercial use, no account or key.
const GEO = process.env.GEO_BASE || 'https://geocoding-api.open-meteo.com',
  API = process.env.METEO_BASE || 'https://api.open-meteo.com';
const SKY = [
  [0, 'jasno'],
  [1, 'skoro jasno'],
  [2, 'polojasno'],
  [3, 'zataženo'],
  [48, 'mlha'],
  [57, 'mrholení'],
  [67, 'déšť'],
  [77, 'sněžení'],
  [82, 'přeháňky'],
  [86, 'sněhové přeháňky'],
  [99, 'bouřky'],
];
const get = async (u) => {
  const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('weather ' + r.status);
  return r.json();
};
// Unknown place returns { miss: 'place' }, a day without a forecast null.
async function forecast(place, date) {
  const g = (await get(`${GEO}/v1/search?count=1&language=cs&name=${encodeURIComponent(place)}`)).results?.[0];
  if (!g) return { miss: 'place' };
  const d = (
    await get(
      `${API}/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&timezone=auto&forecast_days=16` +
        '&daily=temperature_2m_min,temperature_2m_max,weather_code,precipitation_sum,wind_speed_10m_max',
    )
  ).daily;
  const i = d.time.indexOf(date);
  if (i < 0 || d.temperature_2m_min[i] == null || d.temperature_2m_max[i] == null) return null;
  const rain = d.precipitation_sum[i],
    text = [SKY.find(([c]) => d.weather_code[i] <= c)?.[1]];
  if (rain >= 0.1) text.push(`srážky ${String(Math.round(rain * 10) / 10).replace('.', ',')} mm`);
  if (d.wind_speed_10m_max[i] != null) text.push(`vítr do ${Math.round(d.wind_speed_10m_max[i])} km/h`);
  return {
    place: g.name,
    min: d.temperature_2m_min[i],
    max: d.temperature_2m_max[i],
    text: text.filter(Boolean).join(', '),
  };
}
module.exports = { forecast };
