const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ce', {
  onSelectionImage:callback=>{const listener=(_,image)=>callback(image);ipcRenderer.on('ce:selection-image',listener);return()=>ipcRenderer.removeListener('ce:selection-image',listener);},
  selectRegion:points=>ipcRenderer.send('ce:selection',points),
  onToast: callback=>{const listener=(_,value)=>callback(value);ipcRenderer.on('ce:toast',listener);return()=>ipcRenderer.removeListener('ce:toast',listener);},
  toastAction: action=>ipcRenderer.send('ce:toast-action',action),
  onUpdate: callback => { const listener=(_,value)=>callback(value);ipcRenderer.on('ce:update',listener);return ()=>ipcRenderer.removeListener('ce:update',listener); },
  onModelProgress: callback => { const listener=(_,value)=>callback(value);ipcRenderer.on('ce:model-progress',listener);return ()=>ipcRenderer.removeListener('ce:model-progress',listener); },
  call: (method, input) => ipcRenderer.invoke('ce:call', method, input),
  onAnswer: callback => { const listener = (_, value) => callback(value); ipcRenderer.on('ce:answer', listener); return () => ipcRenderer.removeListener('ce:answer', listener); },
});
