const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ssrLab', {
  layout: (mode) => ipcRenderer.send('ssr-lab:layout', String(mode)),
  finish: (reason) => ipcRenderer.send('ssr-lab:finish', String(reason)),
  exit: () => ipcRenderer.send('ssr-lab:exit'),
});
