const path=require('node:path');
function cropRect(points,view,image){
 if(!points||![points.x1,points.x2,points.y1,points.y2,view.width,view.height,image.width,image.height].every(Number.isFinite)||view.width<=0||view.height<=0)throw new Error('框選範圍無效。');
 const left=Math.max(0,Math.min(view.width,Math.min(points.x1,points.x2))),right=Math.max(0,Math.min(view.width,Math.max(points.x1,points.x2)));
 const top=Math.max(0,Math.min(view.height,Math.min(points.y1,points.y2))),bottom=Math.max(0,Math.min(view.height,Math.max(points.y1,points.y2)));
 const x=Math.floor(left/view.width*image.width),y=Math.floor(top/view.height*image.height),width=Math.min(image.width-x,Math.ceil((right-left)/view.width*image.width)),height=Math.min(image.height-y,Math.ceil((bottom-top)/view.height*image.height));
 if(width<4||height<4)throw new Error('請框選較大的題目範圍。');return{x,y,width,height};
}
function selectRegion({BrowserWindow,ipcMain},display,image){return new Promise((resolve,reject)=>{
 const bounds=display.bounds,win=new BrowserWindow({...bounds,show:false,frame:false,resizable:false,skipTaskbar:true,backgroundColor:'#111111',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 let done=false,timer;const finish=(value,error)=>{if(done)return;done=true;clearTimeout(timer);ipcMain.removeListener('ce:selection',listener);if(!win.isDestroyed())win.close();error?reject(error):resolve(value);};
 const listener=(event,points)=>{if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)return;try{finish(points?image.crop(cropRect(points,bounds,image.getSize())):null);}catch(error){finish(null,error);}};
 ipcMain.on('ce:selection',listener);win.on('closed',()=>finish(null));win.webContents.on('did-fail-load',()=>finish(null,new Error('無法開啟框選視窗。')));
 win.webContents.once('render-process-gone',()=>finish(null,new Error('框選視窗意外結束，請重新按快捷鍵。')));
 win.once('unresponsive',()=>finish(null,new Error('框選視窗沒有回應，請重新按快捷鍵。')));
 win.webContents.setWindowOpenHandler?.(()=>({action:'deny'}));win.webContents.on('will-navigate',event=>event.preventDefault());
 timer=setTimeout(()=>finish(null,new Error('框選視窗載入逾時，請重新按快捷鍵。')),10000);
 win.webContents.once('did-finish-load',()=>{clearTimeout(timer);if(done)return;try{win.webContents.send('ce:selection-image',image.toDataURL());win.setAlwaysOnTop(true,'screen-saver');if(process.platform==='darwin')win.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true});win.show();win.focus();}catch{finish(null,new Error('無法顯示框選視窗。'));}});
 win.loadFile(path.join(__dirname,'selection.html')).catch(error=>finish(null,error));
});}
module.exports={cropRect,selectRegion};
