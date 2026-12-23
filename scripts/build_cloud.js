// Sestaví verzi s vlastním přihlášením do dist/: společná aplikace + cloud/ + nastavení Firebase.
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  root = path.join(__dirname, '..'),
  dist = process.env.DIST || path.join(root, 'dist'),
  at = (...a) => path.join(root, ...a);
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(at('app'), dist, { recursive: true });
fs.rmSync(path.join(dist, 'js/local.js'));
for (const f of ['manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'])
  fs.copyFileSync(at('cloud', f), path.join(dist, f));
// Písmo i čtečka kódů jsou součástí aplikace, takže se nic nestahuje od třetích stran a funguje to i bez signálu.
fs.rmSync(path.join(dist, 'vendor'), { recursive: true });
fs.mkdirSync(path.join(dist, 'vendor'));
fs.copyFileSync(at('node_modules/@zxing/library/umd/index.min.js'), path.join(dist, 'vendor/zxing.js'));
// Čtení InBody v telefonu: PDF a rozpoznávání písma. Stáhne se, až když je potřeba.
for (const f of ['pdf.min.js', 'pdf.worker.min.js', 'pdfjs-LICENSE.txt'])
  fs.copyFileSync(at('app/vendor', f), path.join(dist, 'vendor', f));
fs.mkdirSync(path.join(dist, 'vendor/ocr'));
for (const [name, f] of Object.entries(require('../server/ocr')))
  fs.copyFileSync(f, path.join(dist, 'vendor/ocr', name));
let fonts = '';
for (const [set, range] of [
  ['latin-ext', 'U+0100-02BA,U+1E00-1E9F,U+20A0-20C0'],
  ['latin', 'U+0000-00FF,U+2000-206F,U+20AC,U+2122,U+2212'],
])
  for (const w of [400, 700]) {
    const f = `courier-prime-${set}-${w}-normal.woff2`;
    fs.copyFileSync(at('node_modules/@fontsource/courier-prime/files', f), path.join(dist, 'vendor', f));
    fonts += `@font-face{font-family:'Courier Prime';font-weight:${w};font-display:swap;src:url(vendor/${f}) format('woff2');unicode-range:${range}}\n`;
  }
fs.copyFileSync(
  at('node_modules/@fontsource/courier-prime/LICENSE'),
  path.join(dist, 'vendor/courier-prime-LICENSE.txt'),
);
fs.writeFileSync(path.join(dist, 'style.css'), fonts + fs.readFileSync(at('app/style.css'), 'utf8'));
fs.copyFileSync(process.env.FB_CONFIG || at('cloud/config.js'), path.join(dist, 'js/config.js'));
require('esbuild').buildSync({
  entryPoints: [at('cloud/src.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2021',
  outfile: path.join(dist, 'js/cloud.js'),
  define: {
    'process.env': '{}',
    // Čas posledního zápisu do repozitáře, v aplikaci je vidět v Propojení jako verze.
    BUILT: JSON.stringify(
      require('child_process').execFileSync('git', ['log', '-1', '--format=%cI'], { cwd: root }).toString().trim(),
    ),
  },
});
const index = path.join(dist, 'index.html'),
  put = (s, a, b) => {
    if (!s.includes(a)) throw Error('index.html: chybí ' + a);
    return s.replace(a, b);
  };
let html = fs.readFileSync(index, 'utf8');
html = put(
  html,
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&display=swap">\n',
  '',
);
// Pomocný skript pro claude.ai tu nemá co dělat a zakázal by ho seznam povolených zdrojů.
html = html.replace(/<script type="module">[\s\S]*?<\/script>\n?/, '');
// Prohlížeč pustí jen skripty z aplikace a dotazy na vyjmenované servery, i kdyby se do stránky dostal cizí kód.
const local = process.env.FB_CONFIG ? ' http://127.0.0.1:9099 http://127.0.0.1:8080' : '',
  csp = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://world.openfoodfacts.org https://search.openfoodfacts.org https://api.open-meteo.com https://geocoding-api.open-meteo.com" +
      local,
  ].join('; ');
html = put(
  html,
  '<meta charset="utf-8">',
  `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">\n<meta name="referrer" content="strict-origin-when-cross-origin">\n<link rel="icon" href="icon-192.png">`,
);
html = put(
  html,
  '<link rel="stylesheet" href="style.css">',
  '<link rel="stylesheet" href="style.css">\n<link rel="manifest" href="manifest.json">\n<link rel="apple-touch-icon" href="icon-180.png">\n<meta name="theme-color" content="#0b1f14">\n<meta name="apple-mobile-web-app-title" content="Doplnit výdej">',
);
html = put(
  html,
  '<script src="js/core.js">',
  '<script src="js/config.js"></script>\n<script src="js/cloud.js"></script>\n<script src="js/core.js">',
);
html = put(
  html,
  '<div id="toast"',
  '<button id="newver" class="main" hidden>Je tu nová verze, načíst</button>\n<div id="toast"',
);
fs.writeFileSync(index, html);
const files = fs
    .readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => path.relative(dist, path.join(f.parentPath, f.name)))
    .sort(),
  hash = crypto.createHash('sha256');
files.forEach((f) => hash.update(f).update(fs.readFileSync(path.join(dist, f))));
const version = hash.digest('hex').slice(0, 12);
fs.writeFileSync(
  index,
  html.replace('<meta charset="utf-8">', `<meta charset="utf-8"><meta name="version" content="${version}">`),
);
fs.writeFileSync(
  path.join(dist, 'sw.js'),
  fs
    .readFileSync(at('cloud/sw.js'), 'utf8')
    .replace('__VERSION__', version)
    .replace('__FILES__', JSON.stringify(['./', ...files.filter((f) => !/^vendor\/(ocr|pdf)/.test(f))])),
);
console.log('dist: ' + files.length + ' souborů');
