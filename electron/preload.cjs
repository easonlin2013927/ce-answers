const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ce', {
  call: (method, input) => ipcRenderer.invoke('ce:call', method, input),
  onAnswer: callback => { const listener = (_, value) => callback(value); ipcRenderer.on('ce:answer', listener); return () => ipcRenderer.removeListener('ce:answer', listener); },
});
