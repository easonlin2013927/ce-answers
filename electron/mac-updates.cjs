const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{createHash}=require('node:crypto'),{execFileSync,spawn}=require('node:child_process');
const REPO='https://github.com/easonlin2013927/ce-answers';
function selectAsset(info,arch){
 if(info.draft||info.prerelease||!/^v\d+\.\d+\.\d+$/.test(info.tag_name))throw new Error('更新版本格式無效。');
 const version=info.tag_name.slice(1),names=[`ce-answers-${version}-mac-${arch}.zip`,`ce-answers-${version}-mac-universal.zip`];
 const asset=names.map(name=>info.assets?.find(a=>a.name===name)).find(Boolean);
 if(!asset||asset.browser_download_url!==`${REPO}/releases/download/${info.tag_name}/${asset.name}`||!Number.isSafeInteger(asset.size)||asset.size<=0||asset.size>1073741824)throw new Error('尚未提供適用此 Mac 的更新檔，請稍後再檢查。');
 return asset;
}
function newer(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number),i=x.findIndex((v,j)=>v!==y[j]);return i>=0&&x[i]>y[i];}
function validateBundle(bundle,version,arch,exec=execFileSync){
 const plist=path.join(bundle,'Contents/Info.plist'),read=key=>exec('/usr/libexec/PlistBuddy',['-c','Print :'+key,plist],{encoding:'utf8'}).trim();
 if(read('CFBundleIdentifier')!=='com.ceanswers.desktop'||read('CFBundleShortVersionString')!==version)throw new Error('更新 App 的識別碼或版本不符。');
 exec('/usr/bin/codesign',['--verify','--deep','--strict',bundle]);exec('/usr/bin/lipo',[path.join(bundle,'Contents/MacOS/ce-answers'),'-verify_arch',arch==='arm64'?'arm64':'x86_64']);
}
class MacUpdates{
 constructor(version,notify,options={}){this.version=version;this.notify=notify;this.fetch=options.fetch||fetch;this.arch=options.arch||process.arch;this.target=options.target||path.resolve(process.execPath,'../../..');this.onQuit=options.onQuit||(()=>{});this.state={status:'idle',percent:0,version:'',manual:false};this.pending=false;}
 set(patch){this.state={...this.state,...patch};this.notify(this.state);return this.state;}
 async check(){
  if(this.pending||['downloading','ready','installing'].includes(this.state.status))return this.state;this.pending=true;this.set({status:'checking',message:''});
  try{const r=await this.fetch('https://api.github.com/repos/easonlin2013927/ce-answers/releases/latest',{headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error();const info=await r.json();
   if(!/^v\d+\.\d+\.\d+$/.test(info.tag_name))throw new Error();const version=info.tag_name.slice(1);
   if(!newer(version,this.version))return this.set({status:'current',version});this.asset=selectAsset(info,this.arch);this.tag=info.tag_name;return this.set({status:'available',version});
  }catch(error){return this.set({status:'error',message:error.message||'無法檢查更新，請稍後再試。'});}finally{this.pending=false;}
 }
 async download(){
  if(this.state.status!=='available'||!this.asset)throw new Error('請先檢查是否有新版本。');this.set({status:'downloading',percent:0,message:''});
  try{
   let expected=this.asset.digest?.match(/^sha256:([a-f0-9]{64})$/)?.[1];
   if(!expected){const r=await this.fetch(`${REPO}/releases/download/${this.tag}/SHA256SUMS`,{signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error('更新驗證清單尚未發布，請稍後重試。');const lines=(await r.text()).split('\n');expected=lines.map(s=>s.trim().split(/\s+/)).find(parts=>parts[1]===this.asset.name)?.[0];}
   if(!/^[a-f0-9]{64}$/.test(expected||''))throw new Error('更新檔缺少可信的 SHA-256 摘要。');
   this.stage=fs.mkdtempSync(path.join(os.tmpdir(),'ce-update-'));const zip=path.join(this.stage,'update.zip');
   const r=await this.fetch(this.asset.browser_download_url,{signal:AbortSignal.timeout(120000)});if(!r.ok||!r.body)throw new Error('無法下載更新。');
   const finalURL=new URL(r.url||this.asset.browser_download_url);if(finalURL.protocol!=='https:'||!['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(finalURL.hostname))throw new Error('更新下載來源不符。');
   const hash=createHash('sha256');let length=0;const fd=fs.openSync(zip,'wx',0o600);
   try{for await(const chunk of r.body){length+=chunk.length;if(length>this.asset.size)throw new Error('更新檔大小不符。');hash.update(chunk);fs.writeSync(fd,chunk);this.set({percent:Math.min(99,length/this.asset.size*100)});}}finally{fs.closeSync(fd);}
   if(length!==this.asset.size||hash.digest('hex')!==expected)throw new Error('更新檔完整性驗證失敗，未安裝。');
   const unpack=path.join(this.stage,'unpacked');fs.mkdirSync(unpack);execFileSync('/usr/bin/ditto',['-x','-k',zip,unpack]);
   this.bundle=path.join(unpack,'ce-answers.app');validateBundle(this.bundle,this.state.version,this.arch);
   return this.set({status:'ready',percent:100});
  }catch(error){this.bundle=null;return this.set({status:'error',message:error.message||'更新下載或驗證失敗。'});}
 }
 async install(){
  if(this.state.status!=='ready'||!this.bundle)throw new Error('更新尚未下載及驗證完成。');
  const target=fs.realpathSync(this.target),parent=path.dirname(target);
  if(path.basename(target)!=='ce-answers.app'||target.startsWith('/Volumes/')||target.includes('/AppTranslocation/'))throw new Error('請先將程式移到 Applications 並從該處開啟，再安裝更新。');
  fs.accessSync(parent,fs.constants.W_OK);validateBundle(this.bundle,this.state.version,this.arch);
  const next=path.join(parent,'.ce-answers-update-'+Date.now()+'.app'),backup=path.join(parent,'ce-answers.previous-'+Date.now()+'.app');
  execFileSync('/usr/bin/ditto',[this.bundle,next]);validateBundle(next,this.state.version,this.arch);
  const script=path.join(this.stage,'install.sh');fs.writeFileSync(script,fs.readFileSync(path.join(__dirname,'mac-install.sh')),{mode:0o600});
  const log=path.join(this.stage,'install.log'),fd=fs.openSync(log,'a',0o600);
  const helper=spawn('/bin/bash',[script,String(process.pid),target,next,backup],{detached:true,stdio:['ignore',fd,fd]});
  await new Promise((resolve,reject)=>{helper.once('spawn',resolve);helper.once('error',reject);});helper.unref();fs.closeSync(fd);
  this.set({status:'installing',message:'正在結束程式並安裝；舊版會保留作為備份。'});this.onQuit();
 }
}
module.exports={MacUpdates,selectAsset,validateBundle,newer};
