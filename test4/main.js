// Paketlenmiş uygulamanın içine eklenen test: test2 senaryolarını gerçek main.js ile çalıştırır
const { app, BrowserWindow } = require('electron');
const t2 = require('fs').readFileSync(require('path').join(__dirname, '..', 'test2', 'main.js'), 'utf8')
  .replace(/require\(path\.join\(__dirname, '\.\.', 'app', 'main\.js'\)\);/, '')
  .replace("'reeder-test2.json'", "'reeder-test4.json'");
new Function('require', '__dirname', 'process', t2)(require, __dirname, process);
