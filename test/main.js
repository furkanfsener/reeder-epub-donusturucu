// Otomatik test: gerçek main.js'i yükler, pencerede senaryoları çalıştırır, sonucu JSON'a yazar
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
const out = path.join(process.env.TEMP, 'claude', 'reeder-test.json');
require(path.join(__dirname, '..', 'app', 'main.js'));
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const res = {}; const errs = [];
  try {
    await wait(500);
    const win = BrowserWindow.getAllWindows()[0];
    win.webContents.on('console-message', (e, level, msg) => { if (level >= 2) errs.push(msg); });
    if (win.webContents.isLoading()) await new Promise(r => win.webContents.once('did-finish-load', r));
    await wait(600);
    const js = s => win.webContents.executeJavaScript(s);
    await js(`localStorage.clear(); 0`);
    res.basics = await js(`(() => { const $ = s => document.querySelector(s);
      return { groups: [...$('#preset').querySelectorAll('optgroup')].map(g => g.label).join(' > '), value: $('#preset').value, desk: typeof window.desk };
    })()`);
    // Kitap: Kobo + kepub + seri + bölüm düzenleyici
    res.book = await js(`(async () => { const $ = s => document.querySelector(s), W = ms => new Promise(r => setTimeout(r, ms));
      $('#tab-book').click(); $('#separate').checked = false; $('#cover').value = 'gen';
      const sel = $('#preset'); sel.value = 'kobo-clara'; sel.dispatchEvent(new Event('change'));
      const r = { kepubRowHidden: $('#kepubRow').hidden };
      $('#review').checked = true; $('#series').value = 'Deneme Serisi'; $('#seriesIdx').value = '2'; $('#title').value = 'Test Kitap';
      $('#paste').value = 'Bölüm 1\\n\\nBirinci bölümün metni burada, yeterince uzun bir paragraf.\\n\\nBölüm 2\\n\\nİkinci bölüm metni.\\n\\nBölüm 3\\n\\nÜçüncü bölüm.';
      $('#paste').dispatchEvent(new Event('input'));
      $('#go').click(); await W(800);
      r.editorShown = !$('#chapEdit').hidden; r.chapCount = $('#chapEdit').querySelectorAll('li').length;
      const inp = $('#chapEdit li input'); inp.value = 'Yeni Ad'; inp.dispatchEvent(new Event('input', { bubbles: true }));
      $('#chapEdit li:nth-child(2) [data-a=merge]').click(); await W(100);
      r.afterMerge = $('#chapEdit').querySelectorAll('li').length;
      $('#chapEdit [data-a=ok]').click(); await W(1500);
      r.resultName = $('#results .res h3')?.textContent; r.status = $('#status').textContent;
      r.bulkHidden = $('#bulk').hidden;
      return r;
    })()`);
    res.bookZip = await js(`(async () => {
      const resEl = document.querySelector('#results .res'); if (!resEl) return 'sonuç yok';
      return 'kontrol aşağıda';
    })()`);
    // EPUB içeriğini incele: sonuç blob'una sayfa içinden erişmek için indirme düğmesi yerine JSZip'i kullan
    res.bookInside = await js(`(async () => {
      const links = []; const orig = URL.createObjectURL; let blob = null;
      URL.createObjectURL = b => { blob = b; return orig(b); };
      HTMLAnchorElement.prototype.click = function () {};
      document.querySelector('#results .res button').click(); await new Promise(r => setTimeout(r, 300));
      URL.createObjectURL = orig;
      if (!blob) return 'blob yakalanamadı';
      const z = await JSZip.loadAsync(blob); const opf = await z.file('OEBPS/content.opf').async('text');
      const c1 = await z.file('OEBPS/c0001.xhtml').async('text'); const nav = await z.file('OEBPS/nav.xhtml').async('text');
      return { koboSpan: (c1.match(/koboSpan/g) || []).length, bookColumns: c1.includes('book-columns'), series: opf.includes('belongs-to-collection') && opf.includes('calibre:series_index" content="2"'), renamed: c1.includes('<h2><span class="koboSpan" id="kobo.1.1">Yeni Ad</span></h2>'), navItems: (nav.match(/<li>/g) || []).length, mergedH3: c1.includes('<h3>') };
    })()`);
    // Profiller
    res.profiles = await js(`(async () => { const $ = s => document.querySelector(s);
      $('#profName').value = 'Kobo Profil'; $('#profSave').click();
      const sel = $('#preset'); sel.value = 'kindle-pw12'; sel.dispatchEvent(new Event('change'));
      $('#profSel').value = 'Kobo Profil'; $('#profSel').dispatchEvent(new Event('change'));
      return { options: $('#profSel').options.length, restored: $('#preset').value };
    })()`);
    // Manga + keskinlik + özel kapak
    res.manga = await js(`(async () => { const $ = s => document.querySelector(s), W = ms => new Promise(r => setTimeout(r, ms));
      document.querySelector('#tab-manga').click();
      const mkf = async (col, name) => { const c = document.createElement('canvas'); c.width = 600; c.height = 900; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,600,900); x.fillStyle = col; x.fillRect(100,100,400,700); x.fillStyle='#000'; x.font='40px sans-serif'; x.fillText('Test', 200, 450); return new File([await new Promise(r => c.toBlob(r, 'image/png'))], name, { type: 'image/png' }); };
      const st = document.querySelector('#fileList'); while (st.querySelector('[data-a=rm]')) { st.querySelector('[data-a=rm]').click(); await W(50); }
      const dt = new DataTransfer(); dt.items.add(await mkf('#888', 'a.png')); dt.items.add(await mkf('#444', 'b.png'));
      const inp = $('#fileIn'); inp.files = dt.files; inp.dispatchEvent(new Event('change'));
      const cv = new DataTransfer(); cv.items.add(await mkf('#c00', 'kapak.png')); $('#coverIn').files = cv.files; $('#coverIn').dispatchEvent(new Event('change'));
      $('#sharp').value = '60'; $('#sharp').dispatchEvent(new Event('input'));
      await W(800); $('#go').click(); await W(2500);
      return { sharpOut: $('#sharpOut').textContent, coverName: $('#coverName').textContent, result: $('#results .res p')?.textContent, status: $('#status').textContent, msgs: $('#msgs').textContent };
    })()`);
    res.drives = await js(`window.desk.drives().then(d => JSON.stringify(d))`);
  } catch (e) { res.fail = String(e && e.stack || e); }
  res.errors = errs;
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  app.exit(0);
});
