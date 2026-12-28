// InBody without Claude: CSV and PDF text are read directly, photos and scans by OCR on the device.
const IBHEAD = {
  w: /^(hmotnost|vaha|weight|telesna hmotnost)$/,
  smm: /kosterni\w* sval|skeletal muscle mass|^smm$/,
  fat: /mnozstvi telesneho tuku|body fat mass|^bfm$/,
  bf: /procento telesneho tuku|percent body fat|^pbf$/,
  ffm: /beztukova|tukuprosta|fat free mass|^ffm$/,
  water: /telesna voda|total body water|^tbw$/,
  prot: /^(bilkovin\w*|protein\w*)$/,
  min: /^(mineral\w*)$/,
  bmr: /bazaln|basal metabolic|^bmr$/,
  visc: /(utrobni|visceral)\w* (tuk|fat)\w*( level)?$/,
  score: /(vysledek|skore) inbody|inbody score/,
  date: /^(datum|date|test date)/,
};
const ibNum = (s) => (/\d/.test(s || '') ? Number(String(s).replace(/\s/g, '').replace(',', '.')) : NaN);
function ibDate(s) {
  const a = s.match(/(20\d\d)\s?[.\-/]?\s?(\d\d)\s?[.\-/]?\s?(\d\d)/),
    b = s.match(/(\d{1,2})[.\-/]\s?(\d{1,2})[.\-/]\s?(20\d\d)/),
    v = a ? [a[1], a[2], a[3]] : b ? [b[3], b[2], b[1]] : null,
    d = v && v.map((x) => x.padStart(2, '0')).join('-');
  return d && isD(d) && d <= now() ? d : null;
}
// CSV from the InBody app: names in the first row, then measurements. The newest is used.
function ibCsv(text) {
  if (!text.trim()) return null;
  const lines = text
      .replace(/^\ufeff/, '')
      .split(/\r?\n/)
      .filter((l) => l.trim()),
    sep = [';', '\t', ','].sort((a, b) => lines[0].split(b).length - lines[0].split(a).length)[0],
    cells = (l) =>
      (
        l.match(sep === ',' ? /("([^"]|"")*"|[^,]*)(,|$)/g : new RegExp(`("([^"]|"")*"|[^${sep}]*)(${sep}|$)`, 'g')) ||
        []
      ).map((c) => (c.endsWith(sep) ? c.slice(0, -1) : c).trim().replace(/^"|"$/g, '').replace(/""/g, '"')),
    head = cells(lines[0]).map((h) =>
      fold(h.replace(/\(.*$/, ''))
        .replace(/[^a-z0-9 ]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    ),
    at = {};
  for (const [k, re] of Object.entries(IBHEAD)) at[k] = head.findIndex((h) => re.test(h));
  const rows = lines
    .slice(1)
    .map((l) => {
      const c = cells(l),
        r = { date: at.date < 0 ? null : ibDate(c[at.date] || '') };
      for (const [k] of IBALL) {
        const n = ibNum(c[at[k]]);
        r[k] = Number.isFinite(n) ? n : null;
      }
      return r;
    })
    .filter((r) => r.w);
  return rows.sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1))[0] || null;
}
// InBody sheet as text lines. Whatever doesn't add up stays empty.
function ibSheet(text) {
  const L = text.split('\n').map((l) => fold(l).replace(/[|_]/g, ' ')),
    lim = Object.fromEntries(IBALL.map(([k, , , a, b]) => [k, [a, b]])),
    inside = (k, v) => v >= lim[k][0] && v <= lim[k][1],
    // Decimals on the line after the label, without the normal range in brackets at the end.
    dec = (l) =>
      [...l.replace(/\([^)]*[~\-–][^)]*\)?/g, ' ').matchAll(/\d{1,3}[.,]\d{1,2}(?!\d)/g)].map((m) => ibNum(m[0])),
    most = (a) => {
      const n = new Map();
      a.forEach((v) => n.set(v, (n.get(v) || 0) + 1));
      const s = [...n].sort((x, y) => y[1] - x[1]);
      return s.length && (s.length === 1 || s[0][1] > s[1][1]) ? s[0][0] : null;
    },
    row = (k, re) => {
      const v = [];
      for (const l of L) {
        const i = l.search(re);
        if (i >= 0) v.push(...dec(l.slice(i)).slice(0, 1));
      }
      return v.find((x) => inside(k, x)) ?? null;
    },
    x = {};
  const wl = L.filter(
    (l) => /hmotnost|weight/.test(l) && !/cilov|kontrol|kostern|target|control|index|bmi|hodnocen/.test(l),
  );
  // The body composition summary line has the normal range after the weight and is the most reliable.
  x.w =
    row('w', /(^|souce\w* .*)(hmotnost|weight)\b.*\(.*[~\-–]/) ?? most(wl.flatMap(dec).filter((v) => inside('w', v)));
  x.water = row('water', /telesna ?voda|body water/);
  x.prot = row('prot', /bilkovin|protein/);
  x.min = row('min', /mineral/);
  x.fat = row('fat', /telesneho tuku.*\(.*[~\-–]|body fat mass/);
  x.ffm = row('ffm', /beztukov|tukuprost|fat ?free mass/);
  if (x.w && x.fat >= x.w) x.fat = null;
  // A lost decimal point (93 for 9.3) is restored only if the parts then add up to the weight.
  const parts = ['water', 'prot', 'min', 'fat'],
    LABEL = {
      water: /telesna ?voda|body water/,
      prot: /bilkovin|protein/,
      min: /mineral/,
      fat: /telesneho tuku|body fat mass/,
    };
  if (x.w && parts.some((k) => !x[k])) {
    const opts = parts.map((k) => {
      if (x[k]) return [x[k]];
      const o = new Set();
      for (const l of L.filter((l) => LABEL[k].test(l))) {
        const m = l
          .slice(l.search(LABEL[k]))
          .replace(/\(.{0,2}\)/, ' ')
          .match(/\d{2,3}/);
        for (const v of m ? [m[0] / 10, m[0] / 100] : []) if (inside(k, v)) o.add(v);
      }
      return [...o];
    });
    const fit = [];
    for (const a of opts[0])
      for (const b of opts[1])
        for (const c of opts[2])
          for (const d of opts[3]) if (Math.abs(a + b + c + d - x.w) < 0.15) fit.push([a, b, c, d]);
    if (fit.length === 1) parts.forEach((k, i) => (x[k] = fit[0][i]));
  }
  const sum = parts.every((k) => x[k]) ? parts.reduce((s, k) => s + x[k], 0) : 0;
  x.odd = !!(sum && x.w && Math.abs(sum - x.w) > 0.3);
  const near = (re) =>
    L.flatMap((l, i) => (re.test(l) ? [i - 1, i, i + 1] : []))
      .filter((i, n, a) => L[i] != null && a.indexOf(i) === n)
      .flatMap((i) => dec(L[i]));
  // Muscle mass sits in a chart next to the scale. Take the value that fits total water and is neither weight nor
  // fat.
  const lean = x.w && x.fat ? x.w - x.fat : 0;
  x.smm = most(
    near(/kostern|skeletal|\bsmm\b/).filter(
      (v) => inside('smm', v) && v !== x.w && v !== x.fat && (!lean || (v > lean * 0.45 && v < lean * 0.65)),
    ),
  );
  // Body fat % is checked against fat / weight, or a tick of the scale could be copied.
  const want = x.w && x.fat ? (x.fat / x.w) * 100 : 0;
  x.bf = want ? (L.flatMap(dec).find((v) => Math.abs(v - want) <= 0.25 && inside('bf', v)) ?? null) : null;
  const int = (re, k) => {
    for (const l of L) {
      const m = l.match(re),
        v = m && ibNum(m[1]);
      if (v && inside(k, v)) return v;
    }
    return null;
  };
  // Numbers in brackets are the normal range. If fat-free mass is known, the metabolic rate must fit it.
  for (const l of L) {
    const m = l.match(/(?:bazaln|basal)[^\d(]*(\d)[ ,.]?(\d{3})\b|(?:bazaln|basal)[^\d(]*(\d{3})\b/),
      v = m && +(m[3] || m[1] + m[2]);
    if (v && inside('bmr', v) && lean && Math.abs(v - 370 - 21.6 * lean) < 40) x.bmr ??= v;
  }
  x.bmr ??= null;
  x.visc = int(/(?:utrobni\w* tuk\w*|visceral fat\w*(?: level)?)[^\d(]{0,6}(\d{1,2})\b(?![.,]\d|\s*[)~-])/, 'visc');
  x.score = int(/(\d{2,3})\s*\/\s*100/, 'score');
  const all = L.join('\n'),
    h = all.match(/\b(1\d\d|2[01]\d)(?:[.,]\d)?\D{0,3}cm(?:\D{0,6}(\d{2})\b)?/);
  x.h = h ? +h[1] : null;
  x.a = h?.[2] ? +h[2] : null;
  x.s = /\b(zena|female)\b/.test(all) ? 'f' : /\b(muz|male)\b/.test(all) ? 'm' : null;
  x.date = L.map(ibDate).find(Boolean) || null;
  return x;
}
// PDF text in lines by position on the page.
async function pdfText(f) {
  await pdfLib();
  const d = await pdfjsLib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise,
    rows = [];
  for (let i = 1; i <= Math.min(4, d.numPages); i++) {
    const { items } = await (await d.getPage(i)).getTextContent(),
      l = {};
    for (const t of items) if (t.str.trim()) (l[Math.round(t.transform[5] / 4)] ??= []).push(t);
    for (const y of Object.keys(l).sort((a, b) => b - a))
      rows.push(
        l[y]
          .sort((a, b) => a.transform[4] - b.transform[4])
          .map((t) => t.str)
          .join(' '),
      );
  }
  d.destroy();
  return rows.join('\n');
}
// Shrinks the photo to a size a phone can process.
async function ocrCanvas(blob) {
  const img = await createImageBitmap(blob).catch(() => {
      throw { code: 'image' };
    }),
    // Small images, e.g. sent through chat, are enlarged, or the numbers would be unreadable.
    long = Math.max(img.width, img.height),
    k = long < 1500 ? 2100 / long : Math.min(1, 2400 / long),
    make = (w, h, src) => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w));
      c.height = Math.max(1, Math.round(h));
      const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = 'high';
      g.drawImage(src, 0, 0, c.width, c.height);
      return [c, g];
    },
    [c, g] = make(img.width * k, img.height * k, img);
  img.close();
  // Evens out shadows by the brightest spot nearby.
  const S = 24,
    W = c.width,
    H = c.height,
    d = g.getImageData(0, 0, W, H),
    p = d.data,
    gw = Math.ceil(W / S),
    gh = Math.ceil(H / S),
    top = new Uint8Array(gw * gh),
    lum = (i) => (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8;
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2) {
      const n = Math.floor(y / S) * gw + Math.floor(x / S),
        v = lum((y * W + x) * 4);
      if (v > top[n]) top[n] = v;
    }
  const light = top.map((_, n) => {
    let m = 90;
    const x0 = n % gw,
      y0 = Math.floor(n / gw);
    for (let y = Math.max(0, y0 - 2); y <= Math.min(gh - 1, y0 + 2); y++)
      for (let x = Math.max(0, x0 - 2); x <= Math.min(gw - 1, x0 + 2); x++) m = Math.max(m, top[y * gw + x]);
    return m;
  });
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      p[i] = p[i + 1] = p[i + 2] = Math.min(255, (lum(i) * 255) / light[Math.floor(y / S) * gw + Math.floor(x / S)]);
    }
  g.putImageData(d, 0, 0);
  return c;
}
// English reads numbers better, Czech reads labels. Both read the sheet and the results are merged.
async function ocr(blobs, sheet = ibSheet, join = ibJoin, ok = (x) => x.w) {
  if (!window.Tesseract)
    await script('vendor/ocr/tesseract.min.js').catch(() => {
      throw { code: 'reader' };
    });
  const dir = new URL('vendor/ocr', document.baseURI).href,
    pages = [];
  for (const b of blobs) pages.push(await ocrCanvas(b));
  const out = [];
  for (const lang of ['eng', 'ces']) {
    // If the OCR files don't download, the library would wait forever.
    const w = await Promise.race([
      Tesseract.createWorker(lang, 1, {
        workerPath: dir + '/worker.min.js',
        corePath: dir,
        langPath: dir,
        workerBlobURL: false,
      }),
      new Promise((_, no) => setTimeout(no, 90000)),
    ]).catch(() => {
      throw { code: 'reader' };
    });
    const read = async (c) => (await w.recognize(c, { rotateAuto: true })).data.text + '\n';
    try {
      let t = '';
      for (let i = 0; i < pages.length; i++) {
        let best = await read(pages[i]);
        // Sideways or upside-down photo: rotate until the expected text is found.
        if (!out.length && !ok(sheet(best)))
          for (const deg of [90, 270, 180]) {
            const c = turned(pages[i], deg),
              x = await read(c);
            if (!ok(sheet(x))) continue;
            pages[i] = c;
            best = x;
            break;
          }
        t += best;
      }
      out.push(sheet(t));
    } finally {
      w.terminate();
    }
  }
  return join(...out);
}
function turned(src, deg) {
  const c = document.createElement('canvas'),
    side = deg % 180 !== 0;
  c.width = side ? src.height : src.width;
  c.height = side ? src.width : src.height;
  const g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2);
  g.rotate((deg * Math.PI) / 180);
  g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}
// Where the two readings disagree, the field stays empty.
function ibJoin(a, b) {
  const x = { odd: a.odd || b.odd };
  for (const k of [...IBALL.map(([k]) => k), 'h', 'a', 's', 'date'])
    x[k] = a[k] == null || a[k] === b[k] ? (b[k] ?? null) : b[k] == null ? a[k] : null;
  return x;
}
// File type from its first bytes, the name and type from a phone may be wrong.
async function ibKind(f) {
  const b = new Uint8Array(await f.slice(0, 16).arrayBuffer()),
    t = String.fromCharCode(...b);
  if (t.startsWith('%PDF')) return 'pdf';
  if (b[0] === 0xff && b[1] === 0xd8) return 'img';
  if (/^(\x89PNG|GIF8|BM)/.test(t) || (t.startsWith('RIFF') && t.slice(8, 12) === 'WEBP')) return 'img';
  if (/^ftyp(hei|hev|mif|msf|avi)/.test(t.slice(4)) || /^(II\*|MM\0)/.test(t) || f.type.startsWith('image/'))
    return 'img';
  if (/csv|text\/plain/.test(f.type) || /\.(csv|txt)$/i.test(f.name)) return 'text';
  throw { code: 'type' };
}
async function ibLocal(fs) {
  const images = [];
  let text = '';
  for (const f of fs) {
    const kind = await ibKind(f);
    if (kind === 'text') {
      const t = await f.text(),
        x = ibCsv(t);
      if (x) return x;
      text += t + '\n';
    } else if (kind === 'pdf') {
      const t = await pdfText(f);
      // A scanned PDF has no text and is read as an image.
      if (ibSheet(t).w) text += t + '\n';
      else images.push(...(await pdfPages(f)));
    } else images.push(f);
  }
  const x = images.length ? await ocr(images) : null;
  return x && text ? ibJoin(ibSheet(text), x) : x || ibSheet(text);
}
