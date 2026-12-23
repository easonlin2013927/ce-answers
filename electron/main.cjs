const { app, BrowserWindow, ipcMain, desktopCapturer, screen, globalShortcut, safeStorage, Tray, Menu, Notification, nativeImage } = require('electron');
const path = require('node:path');
const { shell, systemPreferences }=require('electron');
const isMac=process.platform==='darwin';
const {menuBarImage}=require('./mac-platform.cjs');
const { SettingsStore,validateSettings } = require('./settings.cjs');
const { answerImage, testConnection, listModels } = require('./providers.cjs');
const { verifiedModels } = require('./model-verification.cjs');
const { ShortcutManager } = require('./shortcut.cjs');
const { TrayActivity, makeSpinnerFrames } = require('./tray-activity.cjs');
const {HistoryStore}=require('./history.cjs');
let history;
const {AnswerToast}=require('./answer-toast.cjs');
const {requestScreenPermission}=require('./screen-permission.cjs');
const {ScreenCapture}=require('./screen-capture.cjs');
const screenCapture=new ScreenCapture({platform:process.platform,status:()=>systemPreferences.getMediaAccessStatus('screen'),sources:options=>desktopCapturer.getSources(options)});
let lastCaptureTest=null;
const {RequestGuard}=require('./request-guard.cjs');
const {VerificationCache}=require('./verification-cache.cjs');
const {selectRegion}=require('./selection.cjs');
const guard=new RequestGuard();let modelCache,updateTimer,checkTimer;
let answerToast;
let activity;
let updates,modelJob=false;
const { UpdateController }=require('./updates.cjs');
const { openModelProgress }=require('./model-progress.cjs');
let win, tray, store, shortcuts, busy = false, paused = false, quitting = false, lastAnswer = '';
const appId = 'com.ceanswers.desktop';
if(!isMac)app.setAppUserModelId(appId);
if(isMac && process.env.CE_MAC_SMOKE==='1' && process.env.CI==='true')app.setPath('userData',path.join(app.getPath('temp'),'ce-mac-smoke-'+Date.now()));
app.on('activate',()=>{if(win)show();});
if (!app.requestSingleInstanceLock()) app.quit();
else {
app.on('second-instance', () => show());
app.whenReady().then(() => {
  store = new SettingsStore(path.join(app.getPath('userData'), 'settings.json'), safeStorage);
  history=new HistoryStore(path.join(app.getPath('userData'),'history'),safeStorage);
  const cacheFile=path.join(app.getPath('userData'),'verified-models.enc');
  modelCache=new VerificationCache({read:()=>history.read(cacheFile),write:entries=>history.write(cacheFile,entries)});
  shortcuts = new ShortcutManager(globalShortcut, () => solve());
  createWindow();
  answerToast=new AnswerToast(require('electron'),()=>{show();win.webContents.send('ce:answer',{openHistory:true});},message=>{show();win.webContents.send('ce:answer',{error:message,openHistory:true});});
  const {UpdatePrompts}=require('./update-prompts.cjs');
  const installUpdate=async()=>{if(busy||modelJob)throw new Error('請等待目前解題或模型驗證完成，再安裝更新。');await updates.install();};
  const prompts=new UpdatePrompts({dialog:require('electron').dialog,enabled:()=>store.settings.autoCheckUpdates,download:()=>updates.download(),install:installUpdate,onError:error=>{show();win.webContents.send('ce:answer',{error:error.message});}});
  const updateChanged=state=>{if(!win.isDestroyed())win.webContents.send('ce:update',state);prompts.changed(state);};
  if(isMac){const {MacUpdates}=require('./mac-updates.cjs');updates=new MacUpdates(app.getVersion(),updateChanged,{arch:app.runningUnderARM64Translation?'arm64':process.arch,onQuit:()=>{quitting=true;app.quit();}});}
  else {
    const {autoUpdater}=require('electron-updater');
    autoUpdater.setFeedURL({provider:'generic',url:'https://github.com/easonlin2013927/ce-answers/releases/latest/download/',timeout:5000});
    updates=new UpdateController(autoUpdater,app.isPackaged,updateChanged,()=>{quitting=true;});
  }
  if(app.isPackaged&&process.env.CI!=='true'){
    const check=()=>{if(store.settings.autoCheckUpdates&&!busy&&!modelJob)void updates.check().catch(()=>{});};
    checkTimer=setTimeout(check,10000);updateTimer=setInterval(check,4*60*60*1000);updateTimer.unref();
  }
  if(isMac)Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'ce-answers',submenu:[{label:'開啟 ce-answers',click:show},{type:'separator'},{role:'quit'}]},{role:'editMenu'},{role:'windowMenu'}]));
  let icon = nativeImage.createFromPath(path.join(__dirname, '../build/icon.png'));
  if(isMac)icon=menuBarImage(icon,nativeImage);
  tray = new Tray(icon.isEmpty() ? nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=') : icon);
  tray.setToolTip('ce-answers');
  activity = new TrayActivity(tray, icon, makeSpinnerFrames().map(bytes => {const image=nativeImage.createFromBuffer(bytes);return isMac?menuBarImage(image,nativeImage):image;}));
  tray.setContextMenu(Menu.buildFromTemplate([{ label: '開啟 ce-answers', click: show }, { label: '暫停快捷鍵', type: 'checkbox', click: item => { paused = item.checked; } }, { type: 'separator' }, { label: '結束', click: () => { quitting = true; app.quit(); } }]));
  tray.on('double-click', show);
  if(isMac)tray.on('click',show);
  try { shortcuts.change(store.settings.shortcut, () => {}); } catch { store.warning = '快捷鍵已被占用，請在設定中更換。'; }
  function connection(input){const stored=input.provider!=='custom' || input.baseUrl===store.settings.baseUrl;return {provider:input.provider,baseUrl:input.baseUrl,allowInsecureHttp:input.allowInsecureHttp,key:input.apiKey?.trim() || (stored?store.getKey(input.provider):'')};}
  ipcMain.handle('ce:call', async (event, method, input) => {
    if (event.sender !== win?.webContents || event.senderFrame !== win.webContents.mainFrame) return { ok: false, error: '無效的來源。' };
    try {
      if(method==='getScreenPermission')return {ok:true,data:isMac?systemPreferences.getMediaAccessStatus('screen'):'granted'};
      if(method==='requestScreenPermission')return {ok:true,data:isMac?await requestScreenPermission({status:()=>systemPreferences.getMediaAccessStatus('screen'),capture:()=>screenCapture.capture(screen.getDisplayNearestPoint(screen.getCursorScreenPoint())),openSettings:()=>shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture')}):{status:'granted'}};
      if(method==='testScreenCapture'){
        if(busy||modelJob)throw new Error('請等待目前的請求完成，再執行截圖測試。');
        busy=true;
        try{const image=await screenCapture.capture(screen.getDisplayNearestPoint(screen.getCursorScreenPoint()));const size=image.getSize();lastCaptureTest={ok:true,at:new Date().toISOString(),...size};return {ok:true,data:size};}
        catch(error){lastCaptureTest={ok:false,at:new Date().toISOString(),code:error.code||'CAPTURE_FAILED'};throw error;}
        finally{busy=false;}
      }
      if(method==='getDiagnostics'){
        const location=process.execPath.includes('/AppTranslocation/')?'AppTranslocation':process.execPath.startsWith('/Volumes/')?'DMG':process.execPath.includes('/Applications/')?'Applications':'other';
        return {ok:true,data:{version:app.getVersion(),platform:process.platform,arch:process.arch,translated:!!app.runningUnderARM64Translation,osRelease:require('node:os').release(),packaged:app.isPackaged,location,screenPermission:isMac?systemPreferences.getMediaAccessStatus('screen'):'granted',encryptionAvailable:safeStorage.isEncryptionAvailable(),keyReadable:!!store.getKey(store.settings.provider),shortcutRegistered:!!shortcuts.current,lastCaptureTest}};
      }
      if(method==='restartApp'){
        if(busy||modelJob||['downloading','installing'].includes(updates.state.status))throw new Error('請等待目前的操作完成，再重新啟動程式。');
        app.relaunch();quitting=true;app.quit();return {ok:true};
      }
      if(method==='openScreenPermission'){if(isMac)await shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture');return {ok:true};}
      if(method==='openProjectLink'){
        const links={project:'https://github.com/easonlin2013927/ce-answers',issues:'https://github.com/easonlin2013927/ce-answers/issues/new?template=bug_report.yml&version='+encodeURIComponent(app.getVersion()),feedback:'https://github.com/easonlin2013927/ce-answers/issues/new/choose',releases:'https://github.com/easonlin2013927/ce-answers/releases/latest'};
        if(!Object.hasOwn(links,input))throw new Error('不支援的專案連結。');
        await shell.openExternal(links[input]);return {ok:true};
      }
      if(method==='getQuotaState')return {ok:true,data:{remainingMs:guard.remaining(input?connection(input):{...store.settings,key:store.getKey(store.settings.provider)})}};
      if(method==='getModelStats')return {ok:true,data:history.stats()};
      if(method==='favoriteHistory')return {ok:true,data:history.favorite(input.id,input.favorite)};
      if(method==='followup'){
        if(busy||modelJob)throw new Error('請等待目前的請求完成。');
        if(!['followup','reveal'].includes(input?.mode)||typeof input.id!=='string')throw new Error('追問格式無效。');
        const question=String(input.question||'').trim(),studentAnswer=String(input.studentAnswer||'').trim();
        if(input.mode==='followup'&&(!question||question.length>1000)||input.mode==='reveal'&&(!studentAnswer||studentAnswer.length>1000))throw new Error('請先填寫追問或你的作答（最多 1000 字）。');
        const original=history.get(input.id);if(!original.image)throw new Error('原題截圖無法讀取。');
        if(!store.settings.consent)throw new Error('請先同意傳送題目截圖。');
        busy=true;win.webContents.send('ce:answer',{busy:true});
        try{const request={...store.settings,key:store.getKey(store.settings.provider),image:original.image.split(',')[1],mode:input.mode,question,studentAnswer,fastAnswers:false};
          const start=performance.now(),answer=await guard.run(request,()=>answerImage(request,undefined,{timeoutMs:30000})),ms=Math.round(performance.now()-start);
          let unsaved=false;try{history.add({answer,image:request.image,provider:request.provider,model:request.model,parentId:input.id,timings:{captureMs:0,aiMs:ms,totalMs:ms}});}catch{unsaved=true;}lastAnswer=answer;notify('ce-answers · 追問回答',answer);win.webContents.send('ce:answer',{text:answer,unsaved,...(unsaved?{error:'追問回答未能保存，請先複製。'}:{})});return {ok:true,data:answer};
        }finally{busy=false;win.webContents.send('ce:answer',{busy:false});}
      }
      if(method==='listHistory')return {ok:true,data:history.list(input ?? 0)};
      if(method==='getHistory')return {ok:true,data:history.get(input)};
      if(method==='deleteHistory'){history.remove(input);lastAnswer='';return {ok:true};}
      if(method==='deleteAllHistory'){
        if(input?.confirm!==true)throw new Error('請先確認全部刪除。');
        if(busy)throw new Error('請等待目前解題完成，再全部刪除。');
        const deleted=history.removeAll();lastAnswer='';answerToast?.dismiss();
        win.webContents.send('ce:answer',{cleared:true});return {ok:true,data:{deleted}};
      }
      if (method === 'getSettings') return { ok: true, data: { ...store.getPublic(), appVersion:app.getVersion(),platform:process.platform } };
      if (method === 'getUpdateState') return {ok:true,data:updates.state};
      if (method === 'checkUpdates') return {ok:true,data:await updates.check()};
      if (method === 'downloadUpdate') return {ok:true,data:await updates.download()};
      if (method === 'installUpdate') {await installUpdate();return {ok:true};}
      if (method === 'saveSettings') {
        if(isMac && input.setupComplete && !store.settings.setupComplete && systemPreferences.getMediaAccessStatus('screen')!=='granted')throw new Error('請先允許 Mac 螢幕錄製權限，再完成設定。');
        const previous=store.settings.autoLaunch,settings=validateSettings(input);let loginChanged=false,warning='';
        if(settings.autoLaunch!==previous){try{app.setLoginItemSettings({openAtLogin:settings.autoLaunch});loginChanged=true;}catch{settings.autoLaunch=previous;warning='其他設定已保存，但系統拒絕變更登入時啟動。請在系統登入項目設定檢查 ce-answers。';}}
        try{const result=shortcuts.change(settings.shortcut,()=>store.save({...input,...settings}));return {ok:true,data:{...result,warning:warning||result.warning}};}
        catch(error){if(loginChanged){try{app.setLoginItemSettings({openAtLogin:previous});}catch{}}throw error;}
      }
      if (method === 'checkShortcut') return { ok: true, data: shortcuts.check(input) };
      if (method === 'listModels') {
        if(modelJob)throw new Error('模型驗證正在進行中。');
        modelJob=true;let progress;
        try {
          const config=connection(input),cached=input.force?null:modelCache.get(config);
          if(cached)return {ok:true,data:cached};
          progress=openModelProgress(win);
          const result=await guard.run(config,()=>verifiedModels(config,undefined,{onProgress:state=>progress.send(state),onRateLimit:error=>guard.block(config,error)}));
          modelCache.put(config,result);
          progress.finish({stage:'驗證完成',message:`已測試 ${result.tested} / ${result.total} 個候選模型，${result.models.length} 個通過。${result.limited ? '其餘模型未測試。' : ''}`});
          return {ok:true,data:{...result,cached:false,verifiedAt:Date.now()}};
        } catch(error){progress?.finish({stage:'驗證失敗',message:error.message});throw error;}
        finally{modelJob=false;}
      }
      if (method === 'testConnection') {const config={...connection(input),model:input.model};await guard.run(config,()=>testConnection(config));return {ok:true};}
      if (method === 'solve') { void solve(); return { ok: true }; }
      if (method === 'testNotification') { notify('ce-answers 通知測試', '通知正常。按 Ctrl+Enter 即可開始解題。'); return { ok: true }; }
      return { ok: false, error: '不支援的操作。' };
    } catch (error) { return { ok: false, error: error.message,code:error.code,retryAfterMs:error.retryAfterMs }; }
  });
  if(isMac && process.env.CE_MAC_SMOKE==='1' && process.env.CI==='true')require('./mac-smoke.cjs')(win,app);
});
}
function createWindow() {
  win = new BrowserWindow({ width: 1080, height: 780, minWidth: 800, minHeight: 650, title: 'ce-answers設定精靈', backgroundColor: '#0b1118', autoHideMenuBar: true, icon: path.join(__dirname, '../build/icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.loadFile(path.join(__dirname, '../dist/index.html'));
  win.on('close', event => { if (!quitting) { event.preventDefault(); win.hide(); } });
}
function show() { if (win&&!win.isDestroyed()) { if(win.isMinimized?.())win.restore();win.show(); win.focus(); if (lastAnswer) win.webContents.send('ce:answer', { openHistory: true }); } }
function notify(title, body) {
  answerToast.show(title,body,store.settings);
}
async function solve() {
  if (busy || paused || modelJob) return;
  if (!store.settings.setupComplete || !store.settings.consent) { show(); return; }
  answerToast?.dismiss();
  busy = true;
  const started=performance.now();
  const requestSettings={...store.settings};
  activity?.start('正在擷取螢幕');
  win?.webContents.send('ce:answer', { busy: true });
  try {
    const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    const thumbnail=await screenCapture.capture(display);
    activity?.phase(requestSettings.captureMode==='region'?'等待框選題目':'AI 正在解題，請稍候');
    const image=requestSettings.captureMode==='region'?await selectRegion(require('electron'),display,thumbnail):thumbnail;
    if(!image)return;
    activity?.phase('AI 正在解題，請稍候');
    const capturedImage=image.toJPEG(80).toString('base64');
    const captured=performance.now();
    const request={...requestSettings,key:store.getKey(requestSettings.provider),image:capturedImage,mode:requestSettings.practiceMode?'hint':undefined};
    lastAnswer = await guard.run(request,()=>answerImage(request,undefined,{timeoutMs:30000}));
    const answered=performance.now();
    const timings={captureMs:Math.round(captured-started),aiMs:Math.round(answered-captured),totalMs:Math.round(answered-started)};
    let unsaved=false;
    try{history.add({answer:lastAnswer,provider:requestSettings.provider,model:requestSettings.model,image:capturedImage,timings,kind:requestSettings.practiceMode?'hint':'answer'});}catch{unsaved=true;}
    notify(`ce-answers · 答案已準備好（${(timings.totalMs/1000).toFixed(1)} 秒）`, lastAnswer);
    activity?.stop(unsaved?'回答已取得，但紀錄保存失敗':'答案已完成');
    win?.webContents.send('ce:answer', { text: lastAnswer,unsaved,...(unsaved?{error:'回答已取得，但無法保存紀錄。請檢查磁碟與 系統加密服務，並先複製此回答。'}:{}) });
  } catch (error) {
    activity?.stop('解題失敗，請查看通知');
    if(isMac&&(error.code==='SCREEN_PERMISSION'||error.code?.startsWith('CAPTURE_'))){lastCaptureTest={ok:false,at:new Date().toISOString(),code:error.code};show();win?.webContents.send('ce:answer',{error:error.message,openPermissions:true});}
    else win?.webContents.send('ce:answer', { error: error.message });
    notify('ce-answers · 操作失敗', error.message);
  }
  finally { busy = false;activity?.stop(); win?.webContents.send('ce:answer', { busy: false }); }
}
app.on('before-quit', () => { quitting = true;clearInterval(updateTimer);clearTimeout(checkTimer); answerToast?.dismiss(); activity?.stop(); });
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => {});
