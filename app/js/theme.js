// Barva a světlý nebo tmavý vzhled. Načítá se v hlavičce, aby stránka neblikla v jiných barvách.
const THEMES = { green: 'Zelená', navy: 'Modrá', red: 'Červená' };
let theme = 'green',
  mode = 'dark';
function setTheme(t, m) {
  if (THEMES[t]) theme = t;
  if (m === 'light' || m === 'dark') mode = m;
  const h = document.documentElement;
  h.dataset.theme = theme;
  h.dataset.mode = mode;
  const bar = document.querySelector('meta[name=theme-color]');
  if (bar) bar.content = getComputedStyle(h).getPropertyValue('--bg').trim() || bar.content;
  try {
    localStorage.setItem('theme', theme + ' ' + mode);
  } catch (e) {}
}
try {
  setTheme(...(localStorage.getItem('theme') || '').split(' '));
} catch (e) {
  setTheme();
}
