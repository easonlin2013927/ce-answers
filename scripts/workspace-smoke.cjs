// Shared UI and IPC checks on Windows and Mac. Only local generated fixtures are used.
module.exports=async(win,app)=>{
 const {safeStorage,nativeImage}=require('electron'),path=require('node:path');const {HistoryStore}=require('../electron/history.cjs');const {selectRegion}=require('../electron/selection.cjs');
 const run=code=>win.webContents.executeJavaScript(code);const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async code=>{const start=Date.now();while(Date.now()-start<6000){if(await run(code))return;await wait(50);}throw new Error('Workspace UI timeout: '+code);};
 await run(`Array.from(document.querySelectorAll('nav button')).find(b=>b.textContent.includes('偏好設定')).click()`);
 await until(`document.querySelector('select[aria-label="擷取方式"]')!==null`);
 if(!await run(`Array.from(document.querySelector('select[aria-label="AI 供應商"]').options).some(o=>o.value==='freeai'&&o.textContent.includes('freeai.com'))`))throw new Error('FreeAI provider option missing');
 const old=(await run(`window.ce.call('getSettings')`)).data;
 const saved=await run(`window.ce.call('saveSettings',${JSON.stringify({...old,captureMode:'region',practiceMode:true,toastPosition:'top-left',toastFontSize:18,toastDuration:0})})`);if(!saved.ok)throw new Error('Workspace settings persistence failed');
 const read=(await run(`window.ce.call('getSettings')`)).data;if(read.captureMode!=='region'||!read.practiceMode||read.toastFontSize!==18)throw new Error('Workspace settings lost');
 const store=new HistoryStore(path.join(app.getPath('userData'),'history'),safeStorage),sample=store.add({answer:'unique_workspace_question',provider:'custom',model:'fixture-vision',image:'aW1hZ2U=',kind:'hint',timings:{captureMs:2,aiMs:120,totalMs:122}});
 await run(`Array.from(document.querySelectorAll('nav button')).find(b=>b.textContent.includes('回答紀錄')).click()`);await until(`document.body.innerText.includes('unique_workspace_question')`);
 await run(`Array.from(document.querySelectorAll('.history-open')).find(b=>b.textContent.includes('unique_workspace_question')).click()`);await until(`document.querySelector('textarea[aria-label="我的作答"]')!==null`);
 if(!await run(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('送出作答並揭露答案')).disabled`))throw new Error('Practice reveal should require an attempt');
 await run(`Array.from(document.querySelectorAll('.history-row')).find(r=>r.textContent.includes('unique_workspace_question')).querySelector('button[aria-pressed]').click()`);await until(`document.body.innerText.includes('已收藏')`);
 const filter=await run(`window.ce.call('listHistory',{query:'unique_workspace_question',favoritesOnly:true})`);if(filter.data.total!==1)throw new Error('Search/favorite IPC failed');
 await run(`Array.from(document.querySelectorAll('nav button')).find(b=>b.textContent.includes('模型速度')).click()`);await until(`document.querySelector('table')!==null`);if(!await run(`document.body.innerText.includes('fixture-vision')`))throw new Error('Model speed comparison missing');
 const rejected=await run(`window.ce.call('followup',{id:${JSON.stringify(sample.id)},mode:'reveal',studentAnswer:''})`);if(rejected.ok)throw new Error('Practice accepted empty student answer');
 // Exercise the real selection window and coordinate bridge without taking or uploading a screen.
 const {BrowserWindow,screen}=require('electron'),display=screen.getPrimaryDisplay(),image=nativeImage.createFromBuffer(require('../electron/tray-activity.cjs').makeSpinnerFrames()[0]);
 const choosing=selectRegion(require('electron'),display,image);const overlay=BrowserWindow.getAllWindows().find(w=>w!==win&&w.webContents.getURL().includes('selection.html'))||BrowserWindow.getAllWindows().find(w=>w!==win);if(!overlay)throw new Error('Selection overlay missing');
 if(overlay.webContents.isLoading())await new Promise(r=>overlay.webContents.once('did-finish-load',r));
 await overlay.webContents.executeJavaScript(`window.ce.selectRegion({x1:0,y1:0,x2:${display.bounds.width/2},y2:${display.bounds.height/2}})`);const crop=await choosing;if(crop.getSize().width!==16||crop.getSize().height!==16)throw new Error('Selection scaling failed');
 store.remove(sample.id);await run(`window.ce.call('saveSettings',${JSON.stringify(old)})`);await run(`Array.from(document.querySelectorAll('nav button')).find(b=>b.textContent.includes('偏好設定')).click()`);
 console.log('Workspace smoke passed: settings, practice gate, search, favorite, stats and real crop window');
};
