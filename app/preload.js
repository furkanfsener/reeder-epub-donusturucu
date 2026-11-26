const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desk', {
  drives: () => ipcRenderer.invoke('drives'),
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  writeFile: (dir, name, data) => ipcRenderer.invoke('write-file', dir, name, data),
  showFile: p => ipcRenderer.invoke('show-file', p),
  unrar: data => ipcRenderer.invoke('unrar', data),
  ocr: (data, lang) => ipcRenderer.invoke('ocr', data, lang)
});
