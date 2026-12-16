const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ce', {
  onUpdate: callback => { const listener=(_,value)=>callback(value);ipcRenderer.on('ce:update',listener);return ()=>ipcRenderer.removeListener('ce:update',listener); },
  onModelProgress: callback => { const listener=(_,value)=>callback(value);ipcRenderer.on('ce:model-progress',listener);return ()=>ipcRenderer.removeListener('ce:model-progress',listener); },
  call: (method, input) => ipcRenderer.invoke('ce:call', method, input),
  onAnswer: callback => { const listener = (_, value) => callback(value); ipcRenderer.on('ce:answer', listener); return () => ipcRenderer.removeListener('ce:answer', listener); },
});
