const path=require('node:path');
class AnswerToast {
  constructor({BrowserWindow,ipcMain,screen},onOpen){
    this.BrowserWindow=BrowserWindow;this.screen=screen;this.onOpen=onOpen;this.window=null;this.timer=null;
    ipcMain.on('ce:toast-action',(event,action)=>{
      const window=this.window;if(!window || event.sender!==window.webContents || event.senderFrame!==window.webContents.mainFrame)return;
      if(action==='open'){this.dismiss();this.onOpen();}else if(action==='dismiss')this.dismiss();
    });
  }
  show(title,body){
    this.dismiss();const area=this.screen.getDisplayNearestPoint(this.screen.getCursorScreenPoint()).workArea;
    const width=Math.min(400,area.width-32),height=Math.min(240,area.height-32);
    const window=new this.BrowserWindow({width,height,x:area.x+area.width-width-16,y:area.y+area.height-height-16,show:false,frame:false,resizable:false,movable:false,minimizable:false,maximizable:false,skipTaskbar:true,focusable:false,alwaysOnTop:true,backgroundColor:'#10231e',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
    this.window=window;window.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true,skipTransformProcessType:true});
    window.webContents.setWindowOpenHandler(()=>({action:'deny'}));window.webContents.on('will-navigate',event=>event.preventDefault());
    window.webContents.once('did-finish-load',()=>{
      if(window.isDestroyed())return;
      window.webContents.send('ce:toast',{title:String(title).slice(0,160),body:String(body).slice(0,1200)});
      window.showInactive();this.timer=setTimeout(()=>{if(this.window===window)this.dismiss();},15000);this.timer.unref?.();
    });
    window.on('closed',()=>{if(this.window===window){clearTimeout(this.timer);this.timer=null;this.window=null;}});
    window.loadFile(path.join(__dirname,'answer-toast.html'));
  }
  dismiss(){clearTimeout(this.timer);this.timer=null;const window=this.window;this.window=null;if(window&&!window.isDestroyed())window.close();}
}
module.exports={AnswerToast};
