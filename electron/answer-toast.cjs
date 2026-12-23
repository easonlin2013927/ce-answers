const path=require('node:path');
class AnswerToast {
 constructor({BrowserWindow,ipcMain,screen},onOpen,onFailure=()=>{}){
  this.BrowserWindow=BrowserWindow;this.screen=screen;this.onOpen=onOpen;this.onFailure=onFailure;this.window=null;this.timer=null;
  ipcMain.on('ce:toast-action',(event,action)=>{
   const win=this.window;if(!win||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)return;
   if(action==='open'){this.dismiss();this.onOpen();}else if(action==='dismiss')this.dismiss();else if(action==='pin'){clearTimeout(this.timer);this.timer=null;win.webContents.send('ce:toast-pinned',true);}
  });
 }
 show(title,body,settings={}){
  try{return this.create(title,body,settings);}catch{this.dismiss();this.onFailure('桌面通知無法顯示，請在回答紀錄查看答案。');}
 }
 create(title,body,settings){
  this.dismiss();const area=this.screen.getDisplayNearestPoint(this.screen.getCursorScreenPoint()).workArea;
  const width=Math.min(440,area.width-32),height=Math.min(280,area.height-32),position=settings.toastPosition||'bottom-right';
  const win=new this.BrowserWindow({width,height,x:position.endsWith('left')?area.x+16:area.x+area.width-width-16,y:position.startsWith('top')?area.y+16:area.y+area.height-height-16,show:false,frame:false,resizable:false,movable:true,minimizable:false,maximizable:false,skipTaskbar:true,focusable:false,alwaysOnTop:true,...(process.platform==='darwin'?{type:'panel'}:{}),backgroundColor:'#10231e',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});
  this.window=win;
  win.setAlwaysOnTop?.(true,'status');
  if(process.platform==='darwin')win.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',event=>event.preventDefault());
  const fail=()=>{if(this.window===win){this.dismiss();this.onFailure('桌面通知無法顯示，請在回答紀錄查看答案。');}};
  const loadTimer=setTimeout(fail,10000);loadTimer.unref?.();win.once('closed',()=>clearTimeout(loadTimer));
  win.webContents.once('did-fail-load',fail);win.webContents.once('render-process-gone',fail);
  win.webContents.once('did-finish-load',()=>{
   clearTimeout(loadTimer);
   if(win.isDestroyed())return;
   try{
   const duration=settings.toastDuration??15;
   win.webContents.send('ce:toast',{title:String(title).slice(0,160),body:String(body).slice(0,16000),fontSize:settings.toastFontSize||14,duration});
   win.showInactive();if(duration>0){this.timer=setTimeout(()=>{if(this.window===win)this.dismiss();},duration*1000);this.timer.unref?.();}
   }catch{fail();}
  });
  win.on('closed',()=>{if(this.window===win){clearTimeout(this.timer);this.timer=null;this.window=null;}});
  const loaded=win.loadFile(path.join(__dirname,'answer-toast.html'));loaded?.catch(fail);
 }
 dismiss(){clearTimeout(this.timer);this.timer=null;const win=this.window;this.window=null;if(win&&!win.isDestroyed())win.close();}
}
module.exports={AnswerToast};
