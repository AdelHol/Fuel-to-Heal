// Přepínač češtiny a angličtiny. Aplikace píše česky, anglický text se doplní až na stránce podle slovníku v en.js.
let lang = 'cs';
try {
  if (localStorage.getItem('lang') === 'en') lang = 'en';
} catch (e) {}
const loc = () => (lang === 'en' ? 'en-GB' : 'cs-CZ'),
  // Jazyk, ve kterém má odpovídat Claude.
  inLang = () => (lang === 'en' ? 'anglicky' : 'česky');
const CZECH = /[ěščřžýáíéúůťďňó]/i;
// Ve vzoru je {#} číslo a {} libovolný text, překlad se na ně odkazuje pořadím {0}, {1}.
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
// Složený text přeloží po větách a pak po částech oddělených čárkou, vždy od nejdelší známé části.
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
// Totéž bez interpunkce na začátku nebo na konci. Pořadová číslice v angličtině tečku nemá.
const dot = (t) => {
  if (/^\d{1,2}\.$/.test(t)) return t.slice(0, -1);
  const [, a, core, z] = t.match(/^([, ]*)(.*?)([.,: ]*)$/),
    v = (a || z) && core ? lookup(core) : null;
  return v == null ? null : a + v + z;
};
// Číslo a jednotka zůstanou na jednom řádku.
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
// Pro místa s textem od Clauda, která se samo nepřekládají.
const tell = (s) => (lang === 'en' ? english(s) : s);
// Názvy, které napsala uživatelka, se nepřekládají, jen ty ze seznamu základních potravin.
const shownName = (s) => (lang === 'en' && Object.hasOwn(EN_FOOD, s) ? EN_FOOD[s] : s),
  own = (s) => `<bdi translate="no">${esc(s)}</bdi>`,
  named = (s) => (Object.hasOwn(EN_FOOD, s) ? esc(s) : own(s));
const ATTRS = ['placeholder', 'aria-label', 'title'],
  was = new WeakMap();
// Přeloží jeden text a zapamatuje si český originál pro přepnutí zpátky.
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
