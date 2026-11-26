// build/icon.svg dosyasından PNG ve ICO üretir:  electron.exe .\simge
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'app', 'build');
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await win.loadURL('data:text/html,<body></body>');
  const svg = fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8');
  const sizes = [1024, 256, 128, 64, 48, 32, 24, 16];
  const pngs = await win.webContents.executeJavaScript(`(async () => {
    const img = new Image(); img.src = 'data:image/svg+xml;base64,' + ${JSON.stringify(Buffer.from(svg).toString('base64'))};
    await img.decode(); const out = {};
    for (const s of ${JSON.stringify(sizes)}) { const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, s, s); out[s] = c.toDataURL('image/png').split(',')[1]; }
    return out; })()`);
  const buf = s => Buffer.from(pngs[s], 'base64');
  fs.writeFileSync(path.join(dir, 'icon.png'), buf(1024));
  fs.writeFileSync(path.join(__dirname, '..', 'app', 'www', 'icon.png'), buf(256));
  // ICO: PNG gömülü girdiler
  const ico = [256, 128, 64, 48, 32, 24, 16], imgs = ico.map(buf);
  const head = Buffer.alloc(6 + 16 * ico.length); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(ico.length, 4);
  let off = head.length;
  ico.forEach((s, i) => { const o = 6 + 16 * i; head[o] = s & 255; head[o + 1] = s & 255; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(imgs[i].length, o + 8); head.writeUInt32LE(off, o + 12); off += imgs[i].length; });
  fs.writeFileSync(path.join(dir, 'icon.ico'), Buffer.concat([head, ...imgs]));
  console.log('simge hazir');
  app.exit(0);
});
