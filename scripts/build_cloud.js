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
fs.copyFileSync(process.env.FB_CONFIG || at('cloud/config.js'), path.join(dist, 'js/config.js'));
require('esbuild').buildSync({
  entryPoints: [at('cloud/src.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2021',
  outfile: path.join(dist, 'js/cloud.js'),
  define: { 'process.env': '{}' },
});
const index = path.join(dist, 'index.html'),
  put = (s, a, b) => {
    if (!s.includes(a)) throw Error('index.html: chybí ' + a);
    return s.replace(a, b);
  };
let html = fs.readFileSync(index, 'utf8');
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
fs.writeFileSync(index, html);
const files = fs
    .readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => path.relative(dist, path.join(f.parentPath, f.name)))
    // Čtení PDF potřebuje Clauda, který v téhle verzi zatím není.
    .filter((f) => !f.startsWith('vendor/'))
    .sort(),
  hash = crypto.createHash('sha256');
files.forEach((f) => hash.update(f).update(fs.readFileSync(path.join(dist, f))));
fs.writeFileSync(
  path.join(dist, 'sw.js'),
  fs
    .readFileSync(at('cloud/sw.js'), 'utf8')
    .replace('__VERSION__', hash.digest('hex').slice(0, 12))
    .replace('__FILES__', JSON.stringify(['./', ...files])),
);
console.log('dist: ' + files.length + ' souborů');
