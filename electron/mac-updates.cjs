class ManualMacUpdates {
  constructor(version,notify,openDownloads,fetchImpl=fetch){this.version=version;this.notify=notify;this.openDownloads=openDownloads;this.fetch=fetchImpl;this.state={status:'idle',percent:0,manual:true};}
  set(patch){this.state={...this.state,...patch};this.notify(this.state);return this.state;}
  async check(){
    if(this.state.status==='checking')return this.state;
    this.set({status:'checking',message:''});const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    try{
      const response=await this.fetch('https://api.github.com/repos/easonlin2013927/ce-answers/releases/latest',{headers:{Accept:'application/vnd.github+json'},signal:controller.signal});
      if(!response.ok)throw new Error('network');const info=await response.json();
      if(!/^v?\d+\.\d+\.\d+$/.test(info.tag_name))throw new Error('version');
      const latest=info.tag_name.replace(/^v/,''),a=latest.split('.').map(Number),b=this.version.split('.').map(Number);
      const first=a.findIndex((n,i)=>n!==b[i]);return this.set({status:first>=0 && a[first]>b[first]?'available':'current',version:latest});
    }catch{return this.set({status:'error',message:'無法檢查更新，請重試或直接開啟 GitHub 下載頁。'});}finally{clearTimeout(timer);}
  }
  async download(){await this.openDownloads();return this.state;}
  install(){throw new Error('免費 Mac 預覽版請手動下載，結束程式後替換 Applications 內的 ce-answers。');}
}
module.exports={ManualMacUpdates};
