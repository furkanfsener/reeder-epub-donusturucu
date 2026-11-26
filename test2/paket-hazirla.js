// dist/win-unpacked kopyasındaki app.asar'a test kancası ekler (yalnızca test kopyası için)
const asar = require(process.argv[2] + '/node_modules/@electron/asar');
const fs = require('fs'), path = require('path');
const res = process.argv[3], tmp = path.join(res, '_x');
(async () => {
  asar.extractAll(path.join(res, 'app.asar'), tmp);
  const m = path.join(tmp, 'main.js');
  fs.writeFileSync(m, fs.readFileSync(m, 'utf8') + `\nrequire(${JSON.stringify(path.join(process.argv[4], 'main.js'))});\n`);
  fs.rmSync(path.join(res, 'app.asar')); fs.rmSync(path.join(res, 'app.asar.unpacked'), { recursive: true, force: true });
  await asar.createPackageWithOptions(tmp, path.join(res, 'app.asar'), { unpackDir: 'node_modules' });
  fs.copyFileSync(path.join(tmp, 'unrar-worker.js'), path.join(res, 'app.asar.unpacked', 'unrar-worker.js'));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('test paketi hazir');
})();
