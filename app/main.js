const { app, BrowserWindow, Menu, shell, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 900, minWidth: 420, minHeight: 600,
    title: 'Reeder EPUB Dönüştürücü', icon: path.join(__dirname, 'www', 'icon.png'), backgroundColor: '#ffffff', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js') }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'www', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  // İndirmeleri "Farklı kaydet" penceresiyle sor, Belgeler klasöründen başla
  win.webContents.session.on('will-download', (e, item) => {
    const def = path.join(app.getPath('documents'), item.getFilename());
    item.setSaveDialogOptions({ defaultPath: def, filters: [{ name: 'EPUB', extensions: ['epub'] }] });
  });
}

/* ---------- USB ile bağlı e-okuyucular ---------- */
const allowedDirs = new Set(); // yalnızca kullanıcının seçtiği ya da bulunan cihaz klasörlerine yazılır
const has = (root, p) => { try { return fs.existsSync(path.join(root, p)); } catch (e) { return false; } };
function describe(root, label) {
  const L = label.toLowerCase(); let kind = '';
  if (has(root, '.kobo') || L.includes('kobo')) kind = 'Kobo';
  else if (L.includes('kindle') || (has(root, 'documents') && has(root, 'system') && has(root, 'audible'))) kind = 'Kindle';
  else if (L.includes('pocketbook') || /^pb\d/.test(L) || has(root, 'system/config/settings')) kind = 'PocketBook';
  else if (L.includes('tolino')) kind = 'Tolino';
  else if (L.includes('reeder')) kind = 'Reeder';
  else if (L.includes('boox') || L.includes('onyx')) kind = 'Boox';
  let folder = '';
  if (kind === 'Kindle') folder = 'documents';
  else if (kind !== 'Kobo') for (const f of ['Books', 'books', 'Book', 'Kitaplar', 'eBooks', 'Documents']) if (has(root, f)) { folder = f; break; }
  const target = path.join(root, folder);
  allowedDirs.add(path.resolve(target));
  return { root, label, kind, folder, target };
}
function listDrives() {
  return new Promise(res => {
    const cmd = 'Get-CimInstance Win32_LogicalDisk -Filter "DriveType=2" | Select-Object DeviceID,VolumeName | ConvertTo-Json -Compress';
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { windowsHide: true, timeout: 10000 }, (err, out) => {
      let arr = [];
      try { const j = JSON.parse(String(out || '').trim() || '[]'); arr = Array.isArray(j) ? j : [j]; } catch (e) {}
      res(arr.filter(d => d && d.DeviceID && fs.existsSync(d.DeviceID + '\\')).map(d => describe(d.DeviceID + '\\', d.VolumeName || '')));
    });
  });
}
ipcMain.handle('drives', () => listDrives());
ipcMain.handle('pick-folder', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'EPUB dosyalarının kaydedileceği klasör', properties: ['openDirectory', 'createDirectory'], defaultPath: app.getPath('documents') });
  if (r.canceled || !r.filePaths[0]) return null;
  allowedDirs.add(path.resolve(r.filePaths[0]));
  return r.filePaths[0];
});
ipcMain.handle('write-file', async (e, dir, name, data) => {
  dir = path.resolve(String(dir));
  if (!allowedDirs.has(dir)) throw new Error('Bu klasöre yazma izni yok');
  if (!fs.existsSync(dir)) throw new Error('Klasör bulunamadı; cihaz çıkarılmış olabilir');
  name = path.basename(String(name)).replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'kitap.epub';
  const ext = /\.kepub\.epub$/i.test(name) ? name.slice(-11) : path.extname(name), stem = name.slice(0, name.length - ext.length);
  let p = path.join(dir, name), n = 2;
  while (fs.existsSync(p)) p = path.join(dir, `${stem} (${n++})${ext}`);
  await fs.promises.writeFile(p, Buffer.from(data));
  return p;
});
ipcMain.handle('show-file', (e, p) => { p = path.resolve(String(p)); if (allowedDirs.has(path.dirname(p))) shell.showItemInFolder(p); });

/* ---------- CBR / RAR açma ---------- */
// asar içindeki yolu, paketten çıkarılmış (asarUnpack) kopyasına çevir
const unpacked = p => p.replace(/app\.asar([\\/])/, 'app.asar.unpacked$1');
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
ipcMain.handle('unrar', (e, data) => new Promise((resolve, reject) => {
  const { Worker } = require('worker_threads');
  const w = new Worker(unpacked(path.join(__dirname, 'unrar-worker.js')), { workerData: { data, wasmPath: unpacked(require.resolve('node-unrar-js/dist/js/unrar.wasm')) } });
  w.once('message', m => { w.terminate(); m.error ? reject(new Error(m.error)) : resolve(m.files.sort((a, b) => natural(a.name, b.name))); });
  w.once('error', err => reject(new Error('RAR arşivi okunamadı: ' + (err && err.message || err))));
  w.once('exit', code => { if (code) reject(new Error('RAR açıcı beklenmedik şekilde kapandı')); });
}));

/* ---------- OCR (taranmış PDF) ---------- */
let ocrWorker = null, ocrLang = '';
function tessdataDir() {
  // dil dosyalarını tek bir klasörde topla (tesseract tek langPath ister)
  const dir = path.join(app.getPath('userData'), 'tessdata');
  fs.mkdirSync(dir, { recursive: true });
  for (const code of ['tur', 'eng']) {
    const dst = path.join(dir, `${code}.traineddata.gz`);
    if (fs.existsSync(dst)) continue;
    const src = unpacked(path.join(path.dirname(require.resolve(`@tesseract.js-data/${code}/package.json`)), '4.0.0_best_int', `${code}.traineddata.gz`));
    fs.copyFileSync(src, dst);
  }
  return dir;
}
async function getOcr(lang) {
  if (ocrWorker && ocrLang === lang) return ocrWorker;
  if (ocrWorker) { await ocrWorker.terminate().catch(() => {}); ocrWorker = null; }
  const { createWorker } = require('tesseract.js');
  const cache = path.join(app.getPath('userData'), 'tesscache'); fs.mkdirSync(cache, { recursive: true });
  ocrWorker = await createWorker(lang, 1, { langPath: tessdataDir(), cachePath: cache, gzip: true, workerPath: unpacked(require.resolve('tesseract.js/src/worker-script/node/index.js')) });
  ocrLang = lang;
  return ocrWorker;
}
ipcMain.handle('ocr', async (e, data, lang) => {
  lang = ['tur+eng', 'eng', 'tur'].includes(lang) ? lang : 'eng';
  const w = await getOcr(lang);
  const { data: r } = await w.recognize(Buffer.from(data));
  return r.text || '';
});
app.on('before-quit', () => { if (ocrWorker) ocrWorker.terminate().catch(() => {}); });

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => app.quit());
