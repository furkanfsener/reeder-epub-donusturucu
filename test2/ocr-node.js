// tesseract.js'i doğrudan Node'da dener (Electron'suz)
const path = require('path'), fs = require('fs'), os = require('os');
const app = path.join(__dirname, '..', 'app');
const { createWorker } = require(path.join(app, 'node_modules', 'tesseract.js'));
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tess-'));
  for (const c of ['tur', 'eng']) fs.copyFileSync(path.join(app, 'node_modules', '@tesseract.js-data', c, '4.0.0_best_int', `${c}.traineddata.gz`), path.join(dir, `${c}.traineddata.gz`));
  const t0 = Date.now();
  const w = await createWorker('tur+eng', 1, { langPath: dir, cachePath: dir, gzip: true, logger: m => { if (m.status && m.progress === 1) console.log('..', m.status); }, errorHandler: e => console.log('HATA', e) });
  console.log('worker hazir', (Date.now() - t0) / 1000, 's');
  const img = process.argv[2];
  if (img) { const r = await w.recognize(fs.readFileSync(img)); console.log('METIN:', r.data.text.slice(0, 200)); }
  await w.terminate();
})().catch(e => { console.log('FAIL', e); process.exit(1); });
