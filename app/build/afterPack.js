// electron-builder: paketlemeden sonra, kurulum dosyası oluşturulmadan önce .exe simgesini değiştir
const { execFileSync } = require('child_process');
const path = require('path');
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const exe = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + '.exe');
  const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'set-icon.ps1'), '-Exe', exe, '-Ico', path.join(__dirname, 'icon.ico')], { encoding: 'utf8' });
  console.log('  • ' + out.trim());
};
