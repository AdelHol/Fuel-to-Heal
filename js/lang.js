// Czech / English switch. The app writes Czech, English is filled in on the page from the dictionary in en.js.
let lang = 'cs';
try {
  if (localStorage.getItem('lang') === 'en') lang = 'en';
} catch (e) {}
const loc = () => (lang === 'en' ? 'en-GB' : 'cs-CZ'),
  // Language Claude should answer in.
  inLang = () => (lang === 'en' ? 'anglicky' : 'česky');
const CZECH = /[ěščřžýáíéúůťďňó]/i;
// In patterns {#} is a number and {} any text, the translation refers to them as {0}, {1}.
const RULES = EN_RULES.map(([cs, en]) => [
  new RegExp(
    '^' +
      cs
        .split(/(\{#?\})/)
        .map((x) =>
          x === '{#}'
            ? '([−+\\d][\\d\\s.,:%/]*?)'
            : x === '{}'
              ? '((?:(?![.?!] [A-ZÁ-Ž]).)+?(?<!,))'
              : x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        )
        .join('') +
      '$',
  ),
  en,
]);
const known = new Map();
function lookup(s) {
  if (Object.hasOwn(EN, s)) return EN[s];
  for (const [re, en] of RULES) {
    const m = s.match(re);
    if (m) return en.replace(/\{(\d)\}/g, (_, i) => english(m[+i + 1]).replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2'));
  }
  return null;
}
// Translates compound text by sentences, then by comma-separated parts, longest known part first.
function pieces(s, cut, glue) {
  const p = s.split(cut);
  if (p.length < 2) return null;
  let hit = false;
  const out = [];
  for (let i = 0; i < p.length;) {
    let j = p.length,
      t = null;
    if (!i) j--;
    for (; j > i; j--) if ((t = lookup(p.slice(i, j).join(glue))) != null) break;
    hit ||= t != null;
    out.push(t ?? (glue === ' ' ? english(p[i]) : p[i]));
    i = Math.max(j, i + 1);
  }
  return hit || glue === ' ' ? out.join(glue) : null;
}
// Same without leading or trailing punctuation. English ordinals have no dot.
const dot = (t) => {
  if (/^\d{1,2}\.$/.test(t)) return t.slice(0, -1);
  const [, a, core, z] = t.match(/^([, ]*)(.*?)([.,: ]*)$/),
    v = (a || z) && core ? lookup(core) : null;
  return v == null ? null : a + v + z;
};
// Keep a number and its unit on one line.
const glue = (t) =>
  t.replace(/(\d) (?=(g|kg|mg|µg|kcal|km|min|h)\b)/g, '$1\u00a0').replace(/\b([CPF]) (?=\d)/g, '$1\u00a0');
function english(s) {
  if (known.has(s)) return known.get(s);
  const t = s.replace(/\u00a0/g, ' ').trim(),
    en = !/\p{L}|^\d{1,2}\.$/u.test(t)
      ? s
      : (lookup(t) ??
        dot(t) ??
        pieces(t, /(?<=[.?!]) (?=[A-ZÁ-Ž])/, ' ') ??
        pieces(t, ', ', ', ') ??
        pieces(t, ' · ', ' · ') ??
        pieces(t, ': ', ': '));
  const out =
    en == null ? s : s.match(/^\s*/)[0] + (en === s ? s.trim() : glue(en.trim())) + (t ? s.match(/\s*$/)[0] : '');
  if (known.size > 5000) known.clear();
  known.set(s, out);
  return out;
}
// For places with text from Claude, which are not translated automatically.
const tell = (s) => (lang === 'en' ? english(s) : s);
// Names typed by the user are not translated, only those from the basic food list.
const shownName = (s) => (lang === 'en' && Object.hasOwn(EN_FOOD, s) ? EN_FOOD[s] : s),
  own = (s) => `<bdi translate="no">${esc(s)}</bdi>`,
  named = (s) => (Object.hasOwn(EN_FOOD, s) ? esc(s) : own(s));
const ATTRS = ['placeholder', 'aria-label', 'title'],
  was = new WeakMap();
// Translates one text and remembers the Czech original for switching back.
function turn(node, name, get, set) {
  const all = was.get(node) || {},
    now = get();
  if (now == null || all[name]?.en === now) return;
  const en = english(now);
  all[name] = { cs: now, en };
  was.set(node, all);
  if (en !== now) set(en);
}
function translate(node) {
  if (node.nodeType === 3) {
    if (!node.parentElement?.closest('script,style,textarea,[translate=no]'))
      turn(
        node,
        'text',
        () => node.data,
        (v) => (node.data = v),
      );
    return;
  }
  if (node.nodeType !== 1 || node.closest('[translate=no]')) return;
  for (const a of ATTRS)
    if (node.hasAttribute(a))
      turn(
        node,
        a,
        () => node.getAttribute(a),
        (v) => node.setAttribute(a, v),
      );
  node.childNodes.forEach(translate);
}
function restore(node) {
  for (const [name, v] of Object.entries(was.get(node) || {}))
    if (name === 'text') node.data === v.en && (node.data = v.cs);
    else if (node.getAttribute(name) === v.en) node.setAttribute(name, v.cs);
  was.delete(node);
  node.childNodes.forEach(restore);
}
const watcher = new MutationObserver((l) => {
  for (const m of l)
    if (m.type === 'childList') m.addedNodes.forEach((n) => n.isConnected && translate(n));
    else if (m.type === 'characterData') translate(m.target);
    else
      turn(
        m.target,
        m.attributeName,
        () => m.target.getAttribute(m.attributeName),
        (v) => m.target.setAttribute(m.attributeName, v),
      );
});
function applyLang() {
  document.documentElement.lang = lang;
  const b = document.getElementById('lang');
  b.textContent = lang === 'en' ? 'CZ' : 'EN';
  b.setAttribute('aria-label', lang === 'en' ? 'Přepnout do češtiny' : 'Switch to English');
  watcher.disconnect();
  if (lang === 'en') {
    translate(document.body);
    watcher.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
  } else restore(document.body);
}
function setLang(v) {
  if (v === lang || !['cs', 'en'].includes(v)) return false;
  lang = v;
  try {
    localStorage.setItem('lang', v);
  } catch (e) {}
  applyLang();
  return true;
}
applyLang();
