// Run with Electron, on an isolated CI Windows desktop. No API calls or screen upload.
const { app, BrowserWindow, nativeImage } = require('electron');
const { makeSpinnerFrames } = require('../electron/tray-activity.cjs');
const fs = require('node:fs');
const path = require('node:path');
app.setPath('userData', path.join(app.getPath('temp'), `ce-answers-smoke-${Date.now()}`));
require('../electron/main.cjs');
const timeout = setTimeout(() => { console.error('Desktop smoke test timed out'); app.exit(1); }, 30000);
app.whenReady().then(async () => {
  try {
    for (const bytes of makeSpinnerFrames()) {
      const frame = nativeImage.createFromBuffer(bytes);
      if (frame.isEmpty() || frame.getSize().width !== 32) throw new Error('Invalid native tray spinner frame');
    }
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) throw new Error('No desktop window');
    if (win.webContents.isLoading()) await new Promise(resolve => win.webContents.once('did-finish-load', resolve));
    await new Promise(resolve => setTimeout(resolve, 1000));
    const state = await win.webContents.executeJavaScript(`(async () => {
      if (typeof require !== 'undefined') throw new Error('Node exposed to renderer');
      if (!window.ce) throw new Error('Preload bridge missing');
      const result = await window.ce.call('getSettings');
      if (!result.ok || result.data.shortcut !== 'Control+Enter') throw new Error('Settings bridge failed');
      if ('keys' in result.data || 'apiKey' in result.data) throw new Error('Secrets exposed');
      if (!document.body.innerText.includes('讓答案，近在指尖')) throw new Error('Wizard missing');
      return true;
    })()`);
    if (!state) throw new Error('Desktop check failed');
    fs.mkdirSync('release/screenshots', { recursive: true });
    fs.writeFileSync('release/screenshots/setup.png', (await win.webContents.capturePage()).toPNG());
    await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('nav button')).find(b => b.textContent.includes('偏好設定')).click()`);
    await new Promise(resolve => setTimeout(resolve, 500));
    const settings = await win.webContents.executeJavaScript(`document.body.innerText.includes('選擇你的 AI 搭檔') && document.body.innerText.includes('登入 Windows')`);
    if (!settings) throw new Error('Settings page missing');
    const emptyModels = await win.webContents.executeJavaScript(`(() => {
      const select = document.querySelector('select[aria-label="可用模型"]');
      return select && select.disabled && select.options.length === 0;
    })()`);
    if (!emptyModels) throw new Error('Model list must be empty before fetching, even with a default or saved model');
    const providerOptions=await win.webContents.executeJavaScript(`(() => {const s=document.querySelector('select[aria-label="AI 供應商"]');return s && s.options.length===16 && Array.from(s.options).some(o=>o.value==='agnes') && Array.from(s.options).some(o=>o.value==='custom');})()`);
    if(!providerOptions)throw new Error('Expanded providers, Agnes or custom server option missing');
    await win.webContents.executeJavaScript(`(async()=>{
      const settings=(await window.ce.call('getSettings')).data;
      const result=await window.ce.call('saveSettings',{...settings,apiKey:'ci-only-placeholder',consent:true,setupComplete:true});
      if(!result.ok)throw new Error('Cannot persist setup completion');
    })()`);
    await new Promise(resolve=>{win.webContents.once('did-finish-load',resolve);win.reload();});
    await new Promise(resolve=>setTimeout(resolve,700));
    const completedSetup=await win.webContents.executeJavaScript(`!Array.from(document.querySelectorAll('nav button')).some(b=>b.textContent.includes('開始使用')) && Array.from(document.querySelectorAll('nav button')).some(b=>b.textContent.includes('程式更新')) && !document.body.innerText.includes('檢查更新') && document.querySelector('.app-logo').naturalWidth>0`);
    if(!completedSetup)throw new Error('Completed setup navigation or update panel missing');
    const {HistoryStore}=require('../electron/history.cjs');
    const {safeStorage}=require('electron');
    const historyStore=new HistoryStore(path.join(app.getPath('userData'),'history'),safeStorage);
    const sample=historyStore.add({answer:'測試回答紀錄：5',provider:'custom',model:'ci-vision',image:nativeImage.createFromPath(path.join(__dirname,'../build/icon.png')).toJPEG(80).toString('base64')});
    await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('nav button')).find(b=>b.textContent.includes('回答紀錄')).click()`);
    await new Promise(resolve=>setTimeout(resolve,300));
    const historyVisible=await win.webContents.executeJavaScript(`document.body.innerText.includes('測試回答紀錄：5') && document.body.innerText.includes('刪除')`);
    if(!historyVisible)throw new Error('Persistent answer history not displayed');
    const removed=await win.webContents.executeJavaScript(`window.ce.call('deleteHistory',${JSON.stringify(sample.id)})`);
    if(!removed.ok || historyStore.list().total!==0)throw new Error('History delete did not persist');
    fs.writeFileSync('release/screenshots/settings.png', (await win.webContents.capturePage()).toPNG());
    await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('nav button')).find(b=>b.textContent.includes('程式更新')).click()`);
    await new Promise(resolve=>setTimeout(resolve,300));
    const updatePage=await win.webContents.executeJavaScript(`document.body.innerText.includes('檢查更新') && !document.querySelector('select') && !document.body.innerText.includes('儲存設定') && document.querySelector('.update-logo').naturalWidth>0`);
    if(!updatePage)throw new Error('Dedicated update page or brand assets missing');
    const projectLinks=await win.webContents.executeJavaScript(`document.body.innerText.includes('GitHub 專案') && document.body.innerText.includes('回報問題／提出建議')`);
    if(!projectLinks)throw new Error('GitHub project and feedback buttons missing');
    const rejectedLink=await win.webContents.executeJavaScript(`window.ce.call('openProjectLink','https://example.com')`);
    if(rejectedLink.ok)throw new Error('Unexpected external URL accepted');
    const {openModelProgress}=require('../electron/model-progress.cjs');
    const progress=openModelProgress(win);
    const child=BrowserWindow.getAllWindows().find(w=>w!==win);
    if(child.webContents.isLoading())await new Promise(resolve=>child.webContents.once('did-finish-load',resolve));
    progress.send({stage:'驗證模型',completed:2,total:4,passed:1});
    await new Promise(resolve=>setTimeout(resolve,150));
    const progressUI=await child.webContents.executeJavaScript(`document.getElementById('bar').value===2 && document.getElementById('bar').max===4 && document.getElementById('stage').textContent==='驗證模型'`);
    if(!progressUI)throw new Error('Model progress window does not reflect actual counts');
    progress.finish({stage:'驗證完成'});child.close();
    fs.writeFileSync('release/screenshots/updates.png', (await win.webContents.capturePage()).toPNG());
    console.log('Desktop smoke passed: wizard, settings, isolated renderer and safe bridge.');
    clearTimeout(timeout); app.exit(0);
  } catch (error) { console.error(error.message); clearTimeout(timeout); app.exit(1); }
});
