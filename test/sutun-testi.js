// orderColumns fonksiyonunu index.html'den alıp sahte iki sütunlu sayfayla dener
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const src = html.match(/function orderColumns[\s\S]*?\n}\n/)[0];
const orderColumns = new Function(src + '; return orderColumns;')();
const items = [{ s: 'BÜYÜK BAŞLIK ORTADA DURUYOR', x: 150, y: 800, w: 300 }];
for (let i = 0; i < 15; i++) items.push({ s: 'Sol satır ' + i + ' metin metin', x: 50, y: 700 - i * 20, w: 220 });
for (let i = 0; i < 15; i++) items.push({ s: 'Sağ satır ' + i + ' metin metin', x: 320, y: 700 - i * 20, w: 220 });
const r = orderColumns(items.slice(), 0, 600).map(i => i.s);
const ok = r[0].startsWith('BÜYÜK') && r[1] === 'Sol satır 0 metin metin' && r[15] === 'Sol satır 14 metin metin' && r[16] === 'Sağ satır 0 metin metin';
const single = Array.from({ length: 25 }, (_, i) => ({ s: 'Tek sütun satırı ' + i, x: 50, y: 700 - i * 20, w: 500 }));
const r2 = orderColumns(single.slice(), 0, 600).map(i => i.s);
console.log('iki sutun dogru sirada:', ok, '| tek sutun bozulmadi:', r2[0] === 'Tek sütun satırı 0' && r2[24] === 'Tek sütun satırı 24');
