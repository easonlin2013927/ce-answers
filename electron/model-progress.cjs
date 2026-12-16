const { BrowserWindow }=require('electron');
const path=require('node:path');
function openModelProgress(parent){
  let done=false,state={stage:'準備連線',completed:0,total:0,passed:0};
  const window=new BrowserWindow({parent,modal:true,width:540,height:350,resizable:false,minimizable:false,maximizable:false,title:'模型圖片驗證',icon:path.join(__dirname,'../build/icon.png'),backgroundColor:'#0e1820',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  window.webContents.on('will-navigate',event=>event.preventDefault());
  function send(value){state=value;if(!window.isDestroyed())window.webContents.send('ce:model-progress',state);}
  window.webContents.on('did-finish-load',()=>send(state));
  window.on('close',event=>{if(!done)event.preventDefault();});
  window.loadFile(path.join(__dirname,'model-progress.html'));
  return {send,finish(value){done=true;send({...state,...value,done:true});}};
}
module.exports={openModelProgress};
