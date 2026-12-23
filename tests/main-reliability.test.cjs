const {test}=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm'),{createRequire}=require('node:module');
async function harness(t,options={}){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'ce-main-test-')),events=[],windows=[];let loginCalls=0,permission='granted',captureCalls=0;
 const image={isEmpty:()=>false,resize(){return this;},toBitmap:()=>Buffer.alloc(18*18*4),setTemplateImage(){},toJPEG:()=>Buffer.from('local-image'),getSize:()=>({width:100,height:100})};
 class Window extends EventEmitter{
  constructor(){super();windows.push(this);this.webContents=new EventEmitter();this.webContents.mainFrame={};this.webContents.send=(channel,value)=>events.push({channel,value});this.webContents.setWindowOpenHandler=()=>{};}
  loadFile(){return Promise.resolve();}isDestroyed(){return false;}show(){this.visible=true;}focus(){}hide(){this.visible=false;}close(){this.emit('closed');}setAlwaysOnTop(){}setVisibleOnAllWorkspaces(){}
 }
 class Tray extends EventEmitter{setToolTip(){}setImage(){}setContextMenu(){}}
 const app=new EventEmitter();Object.assign(app,{runningUnderARM64Translation:!!options.translated,isPackaged:false,requestSingleInstanceLock:()=>true,whenReady:()=>Promise.resolve(),getPath:()=>directory,getVersion:()=> '0.2.2',getAppPath:()=> '/Applications/ce-answers.app/Contents/Resources/app.asar',setLoginItemSettings:()=>{loginCalls++;throw new Error('OS denied login item');},relaunch:()=>events.push({restart:true}),quit:()=>app.emit('before-quit')});
 const ipcMain=new EventEmitter();ipcMain.handle=(_channel,handler)=>{ipcMain.handler=handler;};
 const electron={app,BrowserWindow:Window,ipcMain,Tray,Menu:{buildFromTemplate:x=>x,setApplicationMenu(){}},nativeImage:{createFromPath:()=>image,createFromBuffer:()=>image,createFromBitmap:()=>image},screen:{getCursorScreenPoint:()=>({x:0,y:0}),getDisplayNearestPoint:()=>({id:7,workArea:{x:0,y:0,width:1000,height:800}})},globalShortcut:{register:()=>true,unregister(){},unregisterAll(){}},safeStorage:{isEncryptionAvailable:()=>true,encryptString:s=>Buffer.from(s),decryptString:b=>b.toString()},systemPreferences:{getMediaAccessStatus:()=>permission},shell:{openExternal:async()=>{}},desktopCapturer:{getSources:async()=>{captureCalls++;return[{display_id:'7',thumbnail:image}];}}};
 const requireMain=createRequire(path.resolve('electron/main.cjs'));
 const requireWithOS=id=>{if(id==='electron')return electron;if(id==='./model-progress.cjs'){const module={exports:{}};vm.runInNewContext(fs.readFileSync('electron/model-progress.cjs','utf8'),{require:requireWithOS,module,__dirname:path.resolve('electron')});return module.exports;}return requireMain(id);};
 const context=vm.createContext({require:requireWithOS,__dirname:path.resolve('electron'),process:{platform:'darwin',arch:options.arch||'arm64',env:{CI:'true'},execPath:options.execPath||'/Applications/ce-answers.app/Contents/MacOS/ce-answers'},setTimeout,clearTimeout,setInterval,clearInterval,performance,console});
 vm.runInContext(fs.readFileSync('electron/main.cjs','utf8'),context);await new Promise(r=>setImmediate(r));
 t.after(()=>{app.emit('before-quit');fs.rmSync(directory,{recursive:true,force:true});});
 const call=(method,input)=>ipcMain.handler({sender:windows[0].webContents,senderFrame:windows[0].webContents.mainFrame},method,input);
 return{call,context,events,windows,setPermission:value=>{permission=value;},get loginCalls(){return loginCalls;},get captureCalls(){return captureCalls;}};
}

test('saving ordinary Mac preferences avoids login-item changes that the OS may deny',async t=>{
 const h=await harness(t),settings=(await h.call('getSettings')).data;
 const result=await h.call('saveSettings',{...settings,toastFontSize:18});
 assert.equal(result.ok,true);assert.equal(h.loginCalls,0);assert.equal(result.data.toastFontSize,18);
});

test('login-item failure does not discard unrelated preferences or falsely enable auto launch',async t=>{
 const h=await harness(t),settings=(await h.call('getSettings')).data;
 const result=await h.call('saveSettings',{...settings,autoLaunch:true,toastFontSize:18});
 assert.equal(result.ok,true);assert.equal(result.data.autoLaunch,false);assert.equal(result.data.toastFontSize,18);assert.match(result.data.warning,/登入/);
});

test('denied capture reveals permission recovery and never records or uploads an answer',async t=>{
 const h=await harness(t),settings=(await h.call('getSettings')).data;
 assert.equal((await h.call('saveSettings',{...settings,apiKey:'fixture-key',setupComplete:true,consent:true})).ok,true);
 h.windows[0].hide();h.setPermission('denied');await vm.runInContext('solve()',h.context);
 assert.equal(h.windows[0].visible,true);assert.ok(h.events.some(e=>e.value?.openPermissions));assert.equal(h.captureCalls,0);
 assert.equal((await h.call('listHistory')).data.total,0);
 assert.ok(!h.events.some(e=>e.value?.text));
});

test('local screen test returns dimensions only and restart is an explicit IPC action',async t=>{
 const h=await harness(t),result=await h.call('testScreenCapture');
 assert.equal(result.ok,true);assert.equal(result.data.width,100);assert.equal(result.data.height,100);
 assert.ok(!JSON.stringify(result).includes('local-image'));assert.equal((await h.call('listHistory')).data.total,0);
 assert.equal((await h.call('restartApp')).ok,true);assert.ok(h.events.some(e=>e.restart));
});

test('an Intel app under Rosetta downloads native ARM updates instead of perpetuating translation',async t=>{
 const h=await harness(t,{arch:'x64',translated:true});assert.equal(vm.runInContext('updates.arch',h.context),'arm64');
 const diagnostics=(await h.call('getDiagnostics')).data;assert.equal(diagnostics.translated,true);assert.equal(diagnostics.arch,'x64');
});

test('diagnostics identify translocated copies without revealing keys, images or user paths',async t=>{
 const h=await harness(t,{execPath:'/private/var/folders/user/AppTranslocation/uuid/d/ce-answers.app/Contents/MacOS/ce-answers'}),settings=(await h.call('getSettings')).data;
 await h.call('saveSettings',{...settings,apiKey:'private-fixture-key'});const d=await h.call('getDiagnostics'),json=JSON.stringify(d);
 assert.equal(d.ok,true);assert.equal(d.data.location,'AppTranslocation');assert.ok(!json.includes('private-fixture-key'));assert.ok(!json.includes('/private/var/'));
 vm.runInContext('busy=true',h.context);assert.equal((await h.call('restartApp')).ok,false);vm.runInContext('busy=false',h.context);
});
