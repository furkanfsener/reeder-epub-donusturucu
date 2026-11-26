// CBR ve OCR testi: gerçek main.js'i geliştirme modunda (node_modules) çalıştırır
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
const out = path.join(process.env.TEMP, 'claude', 'reeder-test2.json');
require(path.join(__dirname, '..', 'app', 'main.js'));
const wait = ms => new Promise(r => setTimeout(r, ms));
const PAGE_HELPERS = `
const W = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s);
const CRC_T = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = u => { let c = 0xFFFFFFFF; for (const b of u) c = CRC_T[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
// RAR 4.x, sıkıştırmasız (store) arşiv
function makeRar(files) {
  const parts = [new Uint8Array([0x52, 0x61, 0x72, 0x21, 0x1A, 0x07, 0x00])];
  const head = (type, flags, extra) => { const size = 7 + extra.length; const b = new Uint8Array(size); const v = new DataView(b.buffer);
    v.setUint8(2, type); v.setUint16(3, flags, true); v.setUint16(5, size, true); b.set(extra, 7);
    v.setUint16(0, crc32(b.subarray(2)) & 0xFFFF, true); return b; };
  parts.push(head(0x73, 0, new Uint8Array(6)));
  for (const [name, data] of files) {
    const nm = new TextEncoder().encode(name), ex = new Uint8Array(25 + nm.length), v = new DataView(ex.buffer);
    v.setUint32(0, data.length, true); v.setUint32(4, data.length, true); v.setUint8(8, 2); v.setUint32(9, crc32(data), true);
    v.setUint32(13, (44 << 25) | (1 << 21) | (1 << 16), true); v.setUint8(17, 20); v.setUint8(18, 0x30); v.setUint16(19, nm.length, true); v.setUint32(21, 0x20, true);
    ex.set(nm, 25); parts.push(head(0x74, 0x8000, ex), data);
  }
  parts.push(head(0x7B, 0x4000, new Uint8Array(0)));
  return new Blob(parts);
}
async function canvasBytes(draw, w, h, type) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); draw(x); return new Uint8Array(await (await new Promise(r => c.toBlob(r, type, 0.92))).arrayBuffer()); }
// yalnızca JPEG görüntüden oluşan tek sayfalık PDF (taranmış belge benzeri)
function makePdf(jpg, w, h) {
  const enc = s => new TextEncoder().encode(s), chunks = [], offs = []; let pos = 0;
  const add = u => { chunks.push(u); pos += u.length; };
  add(enc('%PDF-1.4\\n'));
  const obj = (n, body, stream) => { offs[n] = pos; add(enc(n + ' 0 obj\\n' + body + (stream ? '\\nstream\\n' : '\\nendobj\\n'))); if (stream) { add(stream); add(enc('\\nendstream\\nendobj\\n')); } };
  const PW = 595, PH = Math.round(595 * h / w);
  const content = enc('q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
  obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + PW + ' ' + PH + ']/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>');
  obj(4, '<</Type/XObject/Subtype/Image/Width ' + w + '/Height ' + h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + jpg.length + '>>', jpg);
  obj(5, '<</Length ' + content.length + '>>', content);
  const xref = pos; let x = 'xref\\n0 6\\n0000000000 65535 f \\n'; for (let i = 1; i <= 5; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \\n';
  add(enc(x + 'trailer\\n<</Size 6/Root 1 0 R>>\\nstartxref\\n' + xref + '\\n%%EOF'));
  return new Blob(chunks, { type: 'application/pdf' });
}
const setFiles = (files) => { const dt = new DataTransfer(); files.forEach(f => dt.items.add(f)); const inp = $('#fileIn'); inp.files = dt.files; inp.dispatchEvent(new Event('change')); };
const clearFiles = async () => { while ($('#fileList [data-a=rm]')) { $('#fileList [data-a=rm]').click(); await W(30); } };
`;
app.whenReady().then(async () => {
  const res = {}; const errs = [];
  try {
    await wait(500);
    const win = BrowserWindow.getAllWindows()[0];
    win.webContents.on('console-message', (e, level, msg) => { if (level >= 2) errs.push(msg); fs.appendFileSync(out + '.log', level + ' ' + msg.slice(0, 300) + '\n'); });
    const poll = setInterval(() => { Promise.race([win.webContents.executeJavaScript(`document.querySelector('#status').textContent`), wait(2000).then(() => 'RENDERER YANIT VERMIYOR')]).then(s => fs.appendFileSync(out + '.log', 'durum: ' + s + '\n')); }, 4000);
    if (win.webContents.isLoading()) await new Promise(r => win.webContents.once('did-finish-load', r));
    await wait(600);
    const js = s => win.webContents.executeJavaScript(`(async () => { ${PAGE_HELPERS} ${s} })()`);
    if (!process.env.SKIP_CBR) res.cbr = await js(`
      $('#tab-manga').click(); $('#separate').checked = false; await clearFiles();
      const p1 = await canvasBytes(x => { x.fillStyle = '#333'; x.fillRect(80, 80, 440, 740); }, 600, 900, 'image/png');
      const p2 = await canvasBytes(x => { x.fillStyle = '#777'; x.fillRect(80, 80, 440, 740); }, 600, 900, 'image/jpeg');
      setFiles([new File([makeRar([['Cilt 1/002.jpg', p2], ['Cilt 1/001.png', p1], ['notlar.txt', new TextEncoder().encode('x')]])], 'Deneme Cilt.cbr')]);
      await W(1500);
      const pv = $('#pvCap').textContent;
      $('#go').click(); await W(3000);
      return { kind: $('#fileList .kind')?.textContent, preview: pv, result: $('#results .res p')?.textContent, status: $('#status').textContent, msgs: $('#msgs').textContent };
    `);
    res.ocr = await js(`
      $('#tab-book').click(); await clearFiles(); $('#results').innerHTML = ''; $('#msgs').innerHTML = ''; $('#review').checked = false; $('#lang').value = 'tr'; $('#ocr').checked = true; $('#title').value = '';
      const sel = $('#preset'); sel.value = 'reeder-6-300'; sel.dispatchEvent(new Event('change'));
      const jpg = await canvasBytes(x => { x.fillStyle = '#000'; x.font = 'bold 64px serif'; x.fillText('BÖLÜM 1', 470, 220);
        x.font = '44px serif'; const L = ['Bu bir deneme metnidir. Şehirde güneş', 'doğarken çocuklar okula gidiyordu ve', 'öğretmen kapıda onları bekliyordu.'];
        L.forEach((t, i) => x.fillText(t, 140, 360 + i * 70)); x.font = '36px serif'; x.fillText('12', 600, 1680); }, 1240, 1754, 'image/jpeg');
      setFiles([new File([makePdf(jpg, 1240, 1754)], 'taranmis.pdf', { type: 'application/pdf' })]);
      await W(300); console.log('pdf eklendi, dosya: ' + $('#fileList').textContent.replace(/\\s+/g, ' ')); const t0 = Date.now(); $('#go').click(); console.log('go tiklandi');
      for (let i = 0; i < 120 && !$('#results .res') && !$('#msgs .err'); i++) await W(500);
      let txt = '';
      const orig = URL.createObjectURL; let blob = null; URL.createObjectURL = b => { blob = b; return orig(b); }; HTMLAnchorElement.prototype.click = function () {};
      $('#results .res button')?.click(); await W(300); URL.createObjectURL = orig;
      let nav = '';
      if (blob) { const z = await JSZip.loadAsync(blob); nav = (await z.file('OEBPS/nav.xhtml').async('text')).match(/<ol>[\\s\\S]*<\\/ol>/)[0].replace(/<\\/li>/g, ' | ').replace(/<[^>]+>/g, ''); window.__nav = nav; for (const n of Object.keys(z.files).filter(n => /c\\d+\\.xhtml$/.test(n))) txt += (await z.file(n).async('text')).replace(/<title>[\\s\\S]*?<\\/title>/, '').replace(/<[^>]+>/g, ' '); }
      return { nav: window.__nav, seconds: Math.round((Date.now() - t0) / 1000), result: $('#results .res p')?.textContent, status: $('#status').textContent, msgs: $('#msgs').textContent, text: txt.replace(/\\s+/g, ' ').trim().slice(0, 300) };
    `);
  } catch (e) { res.fail = String(e && e.stack || e); }
  res.errors = errs;
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  app.exit(0);
});
