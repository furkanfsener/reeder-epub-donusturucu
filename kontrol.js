// Kullanım: ELECTRON_RUN_AS_NODE=1 "Reeder EPUB Donusturucu.exe" kontrol.js <index.html> [app.asar]
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
scripts.forEach((s, i) => { new vm.Script(s, { filename: 'inline-' + i + '.js' }); });
console.log('sozdizimi tamam:', scripts.length, 'script');
if (process.argv[3]) {
  const a = process.argv[3];
  const packed = fs.readFileSync(a + '/www/index.html', 'utf8');
  console.log('asar okunabildi, index.html esit:', packed === html, '| main.js:', fs.existsSync(a + '/main.js'), '| pdf.worker:', fs.statSync(a + '/www/vendor/pdf.worker.min.js').size);
}
