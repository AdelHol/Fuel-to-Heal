// OCR files served to the app under vendor/ocr/. Versions are pinned in package-lock.json.
const path = require('path');
module.exports = Object.fromEntries(
  [
    'tesseract.js/dist/tesseract.min.js',
    'tesseract.js/dist/worker.min.js',
    'tesseract.js-core/tesseract-core-lstm.wasm.js',
    'tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
    'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
    '@tesseract.js-data/ces/4.0.0_best_int/ces.traineddata.gz',
    '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
    'tesseract.js/LICENSE.md',
  ].map((f) => [path.basename(f), path.join(__dirname, '../node_modules', f)]),
);
