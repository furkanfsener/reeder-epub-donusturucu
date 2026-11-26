// RAR açma ayrı iş parçacığında çalışır; unrar'ın wasm çalışma zamanı ana süreci etkilemez
const { parentPort, workerData } = require('worker_threads');
const { createExtractorFromData } = require('node-unrar-js');
const fs = require('fs');
const IMG_RE = /\.(jpe?g|png|webp|gif|bmp)$/i;
(async () => {
  const { data, wasmPath } = workerData;
  const wasm = fs.readFileSync(wasmPath);
  let ex;
  try { ex = await createExtractorFromData({ wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength), data }); }
  catch (err) { return parentPort.postMessage({ error: 'RAR arşivi açılamadı (bozuk ya da desteklenmeyen biçim)' }); }
  const ok = h => !h.flags.directory && IMG_RE.test(h.name) && !/(^|[\\/])(__MACOSX|\.)/.test(h.name);
  try {
    const out = [];
    const { files } = ex.extract({ files: ok });
    for (const f of files) if (f.extraction) out.push({ name: f.fileHeader.name, data: f.extraction });
    parentPort.postMessage({ files: out }, out.map(f => f.data.buffer));
  } catch (err) {
    const r = String(err && err.reason || '');
    parentPort.postMessage({ error: /PASSWORD/.test(r) ? 'Arşiv parolalı; parolasız bir kopya kullan' : 'RAR arşivi okunamadı: ' + (err && err.message || err) });
  }
})();
