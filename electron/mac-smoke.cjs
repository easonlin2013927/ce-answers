// CI-only packaged application startup checks. No screenshots or paid AI calls.
module.exports=(window,app)=>{
 const fs=require('node:fs');let stage='page load';const timer=setTimeout(()=>{console.error('Packaged Mac smoke timed out at '+stage);app.exit(1);},60000);
 function phase(value){stage=value;console.log('Mac smoke:',stage);}
 window.webContents.on('did-fail-load',(_event,code,description)=>console.error('Mac page load failed',code,description));
 window.webContents.on('render-process-gone',(_event,details)=>console.error('Mac renderer exited',details));
 async function run(){try{
   phase('settings and platform IPC');
   const result=await window.webContents.executeJavaScript(`(async()=>{
     if(typeof require!=='undefined')throw new Error('Node exposed');
     const settings=await window.ce.call('getSettings');
     const permission=await window.ce.call('getScreenPermission');
     const updates=await window.ce.call('getUpdateState');
     if(!settings.ok || settings.data.platform!=='darwin')throw new Error('Mac platform missing');
     if(!permission.ok || typeof permission.data!=='string')throw new Error('Screen permission check unavailable');
     if(!updates.ok || updates.data.manual!==false)throw new Error('Verified Mac updater missing');
     if(!document.querySelector('.app-logo') || !document.querySelector('.app-logo').naturalWidth)throw new Error('Brand asset missing');
     return {platform:settings.data.platform,permission:permission.data,manualUpdates:updates.data.manual};
   })()`);
   phase('permission controls');
   await window.webContents.executeJavaScript(`Array.from(document.querySelectorAll('nav button')).find(b=>b.textContent.includes('偏好設定')).click()`);
   await new Promise(resolve=>setTimeout(resolve,300));
   const permissionPanel=await window.webContents.executeJavaScript(`document.querySelector('[data-screen-permissions]')!==null && Array.from(document.querySelectorAll('[data-screen-permissions] button')).length>=6`);
   if(!permissionPanel)throw new Error('Mac permission controls missing');
   await window.webContents.executeJavaScript(`Array.from(document.querySelectorAll('[data-screen-permissions] button')).find(b=>b.textContent.includes('顯示診斷資訊')).click()`);
   await new Promise(resolve=>setTimeout(resolve,150));
   const diagnostics=await window.webContents.executeJavaScript(`document.querySelector('[data-screen-permissions] pre')?.textContent||''`);
   if(!diagnostics.includes('screenPermission')||!diagnostics.includes('lastCaptureTest')||diagnostics.includes('apiKey'))throw new Error('Safe Mac diagnostic controls missing');
   phase('desktop notification');
   await window.webContents.executeJavaScript(`window.ce.call('testNotification')`);
   const {BrowserWindow}=require('electron');const toast=BrowserWindow.getAllWindows().find(w=>w!==window && w.webContents.getURL().includes('answer-toast.html')) || BrowserWindow.getAllWindows().find(w=>w!==window);
   if(!toast)throw new Error('Mac answer notification window missing');
   if(toast.webContents.isLoading())await new Promise(resolve=>toast.webContents.once('did-finish-load',resolve));
   await new Promise(resolve=>setTimeout(resolve,150));
   const toastText=await toast.webContents.executeJavaScript(`document.getElementById('body').textContent`);
   if(!toast.isVisible() || toast.isFocused() || !toastText.includes('通知正常'))throw new Error('Mac answer notification not visible or steals focus');
   await toast.webContents.executeJavaScript(`window.ce.toastAction('dismiss')`);
   await new Promise(resolve=>setTimeout(resolve,100));
   if(!toast.isDestroyed())throw new Error('Mac answer notification cannot be dismissed');
   phase('workspace settings, history and region selection');
   await require('../scripts/workspace-smoke.cjs')(window,app);
   result.desktopNotification=true;result.permissionControls=true;result.workspace=true;
   fs.mkdirSync('release',{recursive:true});fs.writeFileSync('release/mac-smoke-'+process.arch+'.json',JSON.stringify(result,null,2));
   console.log('Packaged Mac startup passed',JSON.stringify(result));clearTimeout(timer);app.exit(0);
 }catch(error){console.error(error.message);clearTimeout(timer);app.exit(1);}}
 if(window.webContents.isLoading())window.webContents.once('did-finish-load',()=>setTimeout(run,500));else setTimeout(run,500);
};
