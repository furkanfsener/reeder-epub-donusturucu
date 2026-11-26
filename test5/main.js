// Panel panel okuma testi: 5 panelli yapay bir manga sayfası üretir, sırayı ve sayıyı denetler
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
const out = path.join(process.env.TEMP, 'claude', 'reeder-test5.json');
require(path.join(__dirname, '..', 'app', 'main.js'));
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const res = {}, errs = [];
  try {
    await wait(500);
    const win = BrowserWindow.getAllWindows()[0];
    win.webContents.on('console-message', (e, level, msg) => { if (level >= 2) errs.push(msg); });
    if (win.webContents.isLoading()) await new Promise(r => win.webContents.once('did-finish-load', r));
    await wait(600);
    const run = mode => win.webContents.executeJavaScript(`(async () => {
      const W = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s);
      const png = async draw => { const c = document.createElement('canvas'); c.width = 1200; c.height = 1800; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1200, 1800); draw(x); return new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'x.png', { type: 'image/png' }); };
      const box = (x, X, Y, w, h, g) => { x.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; x.fillRect(X, Y, w, h); x.lineWidth = 6; x.strokeStyle = '#000'; x.strokeRect(X, Y, w, h); };
      // sağdan sola okuma sırasıyla gri tonlar: 30, 70, 110, 150, 190
      const page = await png(x => {
        box(x, 620, 60, 520, 540, 30); box(x, 60, 60, 520, 540, 70);
        box(x, 60, 640, 1080, 520, 110); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(600, 900, 220, 120, 0, 0, 7); x.fill(); x.fillStyle = '#000'; x.font = '40px serif'; x.fillText('Neredesin?!', 500, 910);
        box(x, 620, 1200, 520, 540, 150); box(x, 60, 1200, 520, 540, 190);
        x.fillStyle = '#000'; x.font = '30px serif'; x.fillText('12', 590, 1785);
      });
      const cover = await png(x => { x.fillStyle = '#000'; x.fillRect(100, 100, 1000, 1600); });
      const f1 = new File([cover], '001.png', { type: 'image/png' }), f2 = new File([page], '002.png', { type: 'image/png' });
      $('#tab-manga').click(); $('#separate').checked = false;
      while ($('#fileList [data-a=rm]')) { $('#fileList [data-a=rm]').click(); await W(30); }
      $('#results').innerHTML = ''; $('#msgs').innerHTML = '';
      $('#fill').checked = false; $('#dir').value = 'rtl'; $('#spread').value = 'split'; $('#panels').value = '${mode}'; $('#panels').dispatchEvent(new Event('change'));
      const dt = new DataTransfer(); [f1, f2].forEach(f => dt.items.add(f)); $('#fileIn').files = dt.files; $('#fileIn').dispatchEvent(new Event('change'));
      await W(1200); $('#pvNext') && !$('#pvNext').disabled && $('#pvNext').click(); await W(1500);
      const caption = $('#pvCap').textContent, hint = !$('#panelsHint').hidden;
      $('#go').click();
      for (let i = 0; i < 60 && !$('#results .res') && !$('#msgs .err'); i++) await W(500);
      const orig = URL.createObjectURL; let blob = null; URL.createObjectURL = b => { blob = b; return orig(b); }; HTMLAnchorElement.prototype.click = function () {};
      $('#results .res button')?.click(); await W(300); URL.createObjectURL = orig;
      const means = [];
      if (blob) { const z = await JSZip.loadAsync(blob);
        const names = Object.keys(z.files).filter(n => /\\.(jpe?g|png)$/i.test(n)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        for (const n of names) { const bm = await createImageBitmap(await z.file(n).async('blob')); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d'); x.drawImage(bm, 0, 0);
          const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; means.push([n.split('/').pop(), bm.width + 'x' + bm.height, Math.round(s / (d.length / 4))]); } }
      while ($('#fileList [data-a=rm]')) { $('#fileList [data-a=rm]').click(); await W(30); }
      const dt2 = new DataTransfer(); dt2.items.add(f2); $('#fileIn').files = dt2.files; $('#fileIn').dispatchEvent(new Event('change')); await W(1500);
      const pvImg = [...document.querySelectorAll('img')].find(i => /önizlemesi/.test(i.alt));
      const pv = pvImg ? await new Promise(async r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(await (await fetch(pvImg.src)).blob()); }) : '';
      return { pv, caption: $('#pvCap').textContent, hint, result: $('#results .res p')?.textContent, msgs: $('#msgs').textContent, images: means };
    })()`);
    res.only = await run('only');
    res.both = await run('both');
    res.off = await run('off');
  } catch (e) { res.fail = String(e && e.stack || e); }
  if (res.only && res.only.pv) { fs.writeFileSync(out.replace('.json', '-onizleme.jpg'), Buffer.from(res.only.pv.split(',')[1], 'base64')); }
  for (const k of ['only', 'both', 'off']) if (res[k]) delete res[k].pv;
  res.errors = errs;
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  app.exit(0);
});
