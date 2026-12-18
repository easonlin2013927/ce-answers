const { app, BrowserWindow, ipcMain, desktopCapturer, screen, globalShortcut, safeStorage, Tray, Menu, Notification, nativeImage } = require('electron');
const path = require('node:path');
const { shell, systemPreferences }=require('electron');
const isMac=process.platform==='darwin';
const {menuBarImage}=require('./mac-platform.cjs');
const { SettingsStore } = require('./settings.cjs');
const { answerImage, testConnection, listModels } = require('./providers.cjs');
const { verifiedModels } = require('./model-verification.cjs');
const { ShortcutManager } = require('./shortcut.cjs');
const { TrayActivity, makeSpinnerFrames } = require('./tray-activity.cjs');
const {HistoryStore}=require('./history.cjs');
let history;
const {AnswerToast}=require('./answer-toast.cjs');
const {requestScreenPermission}=require('./screen-permission.cjs');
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
  shortcuts = new ShortcutManager(globalShortcut, () => solve());
  createWindow();
  if(isMac)answerToast=new AnswerToast(require('electron'),()=>{show();win.webContents.send('ce:answer',{openHistory:true});});
  const updateChanged=state=>{if(!win.isDestroyed())win.webContents.send('ce:update',state);};
  if(isMac){const {ManualMacUpdates}=require('./mac-updates.cjs');updates=new ManualMacUpdates(app.getVersion(),updateChanged,()=>shell.openExternal('https://github.com/easonlin2013927/ce-answers/releases/latest'));}
  else {
    const {autoUpdater}=require('electron-updater');
    autoUpdater.setFeedURL({provider:'generic',url:'https://github.com/easonlin2013927/ce-answers/releases/latest/download/',timeout:5000});
    updates=new UpdateController(autoUpdater,app.isPackaged,updateChanged,()=>{quitting=true;});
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
      if(method==='requestScreenPermission')return {ok:true,data:isMac?await requestScreenPermission({status:()=>systemPreferences.getMediaAccessStatus('screen'),capture:()=>desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:1,height:1}}),openSettings:()=>shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture')}):{status:'granted'}};
      if(method==='openScreenPermission'){if(isMac)await shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture');return {ok:true};}
      if(method==='openProjectLink'){
        const links={project:'https://github.com/easonlin2013927/ce-answers',issues:'https://github.com/easonlin2013927/ce-answers/issues/new?template=bug_report.yml&version='+encodeURIComponent(app.getVersion()),feedback:'https://github.com/easonlin2013927/ce-answers/issues/new/choose',releases:'https://github.com/easonlin2013927/ce-answers/releases/latest'};
        if(!Object.hasOwn(links,input))throw new Error('不支援的專案連結。');
        await shell.openExternal(links[input]);return {ok:true};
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
      if (method === 'installUpdate') {if(busy || modelJob)throw new Error('請等待目前的解題或模型驗證完成再安裝。');updates.install();return {ok:true};}
      if (method === 'saveSettings') {
        if(isMac && input.setupComplete && !store.settings.setupComplete && systemPreferences.getMediaAccessStatus('screen')!=='granted')throw new Error('請先允許 Mac 螢幕錄製權限，再完成設定。');
        const result = shortcuts.change(input.shortcut, () => store.save(input));
        app.setLoginItemSettings({ openAtLogin: result.autoLaunch });
        return { ok: true, data: result };
      }
      if (method === 'checkShortcut') return { ok: true, data: shortcuts.check(input) };
      if (method === 'listModels') {
        if(modelJob)throw new Error('模型驗證正在進行中。');
        modelJob=true;let progress;
        try {
          progress=openModelProgress(win);
          const result=await verifiedModels(connection(input),undefined,{onProgress:state=>progress.send(state)});
          progress.finish({stage:'驗證完成',message:`已測試 ${result.tested} / ${result.total} 個候選模型，${result.models.length} 個通過。${result.limited ? '其餘模型未測試。' : ''}`});
          return {ok:true,data:result};
        } catch(error){progress?.finish({stage:'驗證失敗',message:error.message});throw error;}
        finally{modelJob=false;}
      }
      if (method === 'testConnection') { await testConnection({ ...connection(input), model: input.model }); return { ok: true }; }
      if (method === 'solve') { void solve(); return { ok: true }; }
      if (method === 'testNotification') { notify('ce-answers 通知測試', '通知正常。按 Ctrl+Enter 即可開始解題。'); return { ok: true }; }
      return { ok: false, error: '不支援的操作。' };
    } catch (error) { return { ok: false, error: error.message }; }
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
function show() { if (win) { win.show(); win.focus(); if (lastAnswer) win.webContents.send('ce:answer', { openHistory: true }); } }
function notify(title, body) {
  if(isMac){answerToast.show(title,body);return;}
  if (!Notification.isSupported()) return;
  const notification = new Notification({ icon: path.join(__dirname, '../build/icon.png'), title, body: body.slice(0, 220), silent: true });
  notification.on('click', show); notification.show();
}
async function solve() {
  if (busy || paused) return;
  if (!store.settings.setupComplete || !store.settings.consent) { show(); return; }
  answerToast?.dismiss();
  busy = true;
  const started=performance.now();
  const requestSettings={...store.settings};
  activity?.start('正在擷取螢幕');
  win?.webContents.send('ce:answer', { busy: true });
  try {
    if(isMac && ['denied','restricted'].includes(systemPreferences.getMediaAccessStatus('screen')))throw new Error('請先至系統設定 → 隱私權與安全性 → 螢幕錄製，允許 ce-answers。授權後結束並重新開啟程式。');
    const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1920, height: 1080 }, fetchWindowIcons: false });
    if(isMac && systemPreferences.getMediaAccessStatus('screen')!=='granted')throw new Error('螢幕錄製權限尚未啟用。請在系統設定允許 ce-answers，並結束後重新開啟程式。');
    const source = sources.find(s => s.display_id === String(display.id)) || (sources.length === 1 ? sources[0] : null);
    if (!source || source.thumbnail.isEmpty()) throw new Error('無法擷取此螢幕，請重新開啟程式後重試。');
    activity?.phase('AI 正在解題，請稍候');
    const capturedImage=source.thumbnail.toJPEG(80).toString('base64');
    const captured=performance.now();
    lastAnswer = await answerImage({ ...requestSettings, key: store.getKey(requestSettings.provider), image: capturedImage }, undefined, { timeoutMs: 30000 });
    const answered=performance.now();
    const timings={captureMs:Math.round(captured-started),aiMs:Math.round(answered-captured),totalMs:Math.round(answered-started)};
    notify(`ce-answers · 答案已準備好（${(timings.totalMs/1000).toFixed(1)} 秒）`, lastAnswer);
    let unsaved=false;
    try{history.add({answer:lastAnswer,provider:requestSettings.provider,model:requestSettings.model,image:capturedImage,timings});}catch{unsaved=true;}
    activity?.stop(unsaved?'回答已取得，但紀錄保存失敗':'答案已完成');
    win?.webContents.send('ce:answer', { text: lastAnswer,unsaved,...(unsaved?{error:'回答已取得，但無法保存紀錄。請檢查磁碟與 系統加密服務，並先複製此回答。'}:{}) });
  } catch (error) { activity?.stop('解題失敗，請查看通知'); win?.webContents.send('ce:answer', { error: error.message }); notify('ce-answers · 請再試一次', error.message); }
  finally { busy = false; win?.webContents.send('ce:answer', { busy: false }); }
}
app.on('before-quit', () => { quitting = true; answerToast?.dismiss(); activity?.stop(); });
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => {});
