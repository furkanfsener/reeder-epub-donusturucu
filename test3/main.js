const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
const log = (...a) => fs.appendFileSync(path.join(process.env.TEMP, 'claude', 'reeder-test3.txt'), a.join(' ') + '\n');
require(path.join(__dirname, '..', 'app', 'main.js'));
process.on('uncaughtException', e => log('uncaught', e && e.stack));
process.on('unhandledRejection', e => log('unhandled', e && e.stack || e));
app.whenReady().then(async () => {
  await new Promise(r => setTimeout(r, 500));
  const win = BrowserWindow.getAllWindows()[0];
  win.webContents.on('console-message', (e, l, m) => log('console', l, m.slice(0, 200)));
  if (win.webContents.isLoading()) await new Promise(r => win.webContents.once('did-finish-load', r));
  log('sayfa yuklendi');
  const t = setTimeout(() => { log('ZAMAN ASIMI'); app.exit(1); }, 60000);
  const t0 = Date.now(); const hb = setInterval(() => log('kalp atisi', ((Date.now() - t0) / 1000).toFixed(1)), 2000);
  try {
    const r = await win.webContents.executeJavaScript(`(async () => {
      const c = document.createElement('canvas'); c.width = 1580; c.height = 2240; const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, 1580, 2240); x.fillStyle = '#000'; x.font = '56px serif'; x.fillText('Bu bir deneme metnidir, şehir.', 160, 400); x.fillText('İkinci satır burada duruyor.', 160, 490);
      const b = await new Promise(r => c.toBlob(r, 'image/png'));
      try { await window.desk.unrar(new Uint8Array([1, 2, 3]).buffer); } catch (e) { console.log('unrar beklenen hata: ' + e.message.slice(0, 80)); }
      console.log('ocr cagriliyor');
      try { return await window.desk.ocr(await b.arrayBuffer(), 'tur+eng'); } catch (e) { return 'HATA: ' + e.message; }
    })()`);
    log('SONUC', JSON.stringify(r));
  } catch (e) { log('exec hata', e.stack); }
  clearTimeout(t); app.exit(0);
});
