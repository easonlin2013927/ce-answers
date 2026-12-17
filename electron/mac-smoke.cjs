// CI-only packaged application startup checks. No screenshots or paid AI calls.
module.exports=(window,app)=>{
 const fs=require('node:fs');const timer=setTimeout(()=>{console.error('Packaged Mac smoke timed out');app.exit(1);},25000);
 async function run(){try{
   const result=await window.webContents.executeJavaScript(`(async()=>{
     if(typeof require!=='undefined')throw new Error('Node exposed');
     const settings=await window.ce.call('getSettings');
     const permission=await window.ce.call('getScreenPermission');
     const updates=await window.ce.call('getUpdateState');
     if(!settings.ok || settings.data.platform!=='darwin')throw new Error('Mac platform missing');
     if(!permission.ok || typeof permission.data!=='string')throw new Error('Screen permission check unavailable');
     if(!updates.ok || updates.data.manual!==true)throw new Error('Manual Mac updater missing');
     if(!document.querySelector('.app-logo') || !document.querySelector('.app-logo').naturalWidth)throw new Error('Brand asset missing');
     return {platform:settings.data.platform,permission:permission.data,manualUpdates:updates.data.manual};
   })()`);
   fs.mkdirSync('release',{recursive:true});fs.writeFileSync('release/mac-smoke-'+process.arch+'.json',JSON.stringify(result,null,2));
   console.log('Packaged Mac startup passed',JSON.stringify(result));clearTimeout(timer);app.exit(0);
 }catch(error){console.error(error.message);clearTimeout(timer);app.exit(1);}}
 if(window.webContents.isLoading())window.webContents.once('did-finish-load',()=>setTimeout(run,500));else setTimeout(run,500);
};
