// README ekran görüntüsü: uygulamayı açar, pencereyi docs/ekran.png olarak kaydeder
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
require(path.join(__dirname, '..', 'app', 'main.js'));
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  await wait(500);
  const win = BrowserWindow.getAllWindows()[0];
  if (win.webContents.isLoading()) await new Promise(r => win.webContents.once('did-finish-load', r));
  win.setContentSize(1280, 860); await wait(1500);
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'ekran.png'), img.toPNG());
  app.exit(0);
});
