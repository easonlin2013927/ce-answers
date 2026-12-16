'use strict';
class UpdateController {
  constructor(updater,packaged,notify,beforeInstall,options={}){
    this.updater=updater;this.packaged=packaged;this.notify=notify;this.beforeInstall=beforeInstall;
    this.checkTimeoutMs=options.checkTimeoutMs || 8000;this.pendingCheck=null;
    this.state={status:'idle',percent:0,version:''};
    updater.autoDownload=false;updater.autoInstallOnAppQuit=false;
    updater.on('update-available',info=>{if(this.state.status==='checking')this.set({status:'available',version:info.version,percent:0});});
    updater.on('update-not-available',()=>{if(this.state.status==='checking')this.set({status:'current',percent:0});});
    updater.on('download-progress',progress=>this.set({status:'downloading',percent:Math.max(0,Math.min(100,progress.percent || 0))}));
    updater.on('update-downloaded',info=>this.set({status:'ready',version:info.version,percent:100}));
    updater.on('error',()=>{if(this.state.status!=='error')this.set({status:'error',message:'更新失敗，請檢查網路並重新檢查更新。'});});
  }
  set(patch){this.state={...this.state,...patch};this.notify(this.state);}
  async check(){
    if(!this.packaged)throw new Error('請使用安裝版檢查更新。');
    if(['checking','downloading','ready'].includes(this.state.status))return this.state;
    if(this.pendingCheck){this.set({status:'error',message:'前一次更新連線尚未結束，請稍後重試，或直接開啟下載頁。'});return this.state;}
    this.set({status:'checking',message:'',percent:0});
    let timer;
    try{
      const pending=Promise.resolve(this.updater.checkForUpdates());
      this.pendingCheck=pending;
      pending.then(()=>{if(this.pendingCheck===pending)this.pendingCheck=null;},()=>{if(this.pendingCheck===pending)this.pendingCheck=null;});
      await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),this.checkTimeoutMs);})]);
    }catch(error){this.set({status:'error',message:error.message==='timeout'?'檢查更新逾時（8 秒），請稍後重試或開啟 GitHub 下載頁。':'無法檢查更新，請確認網路或稍後再試。'});}
    finally{clearTimeout(timer);}
    return this.state;
  }
  async download(){
    if(this.state.status!=='available')throw new Error('請先檢查是否有新版本。');
    this.set({status:'downloading',percent:0});
    try{await this.updater.downloadUpdate();}catch{this.set({status:'error',message:'下載或驗證更新失敗，請重新檢查更新。'});}
    return this.state;
  }
  install(){if(this.state.status!=='ready')throw new Error('更新尚未下載完成。');this.beforeInstall();this.updater.quitAndInstall(false,true);}
}
module.exports={UpdateController};
