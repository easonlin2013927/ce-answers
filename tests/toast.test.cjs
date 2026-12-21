const {test}=require('node:test');const assert=require('node:assert/strict');const {EventEmitter}=require('node:events');
const {AnswerToast}=require('../electron/answer-toast.cjs');
test('answer toast shows without focus and rejects messages from foreign windows',()=>{
 class Window extends EventEmitter{constructor(options){super();this.options=options;this.webContents=new EventEmitter();this.webContents.mainFrame={};this.webContents.send=()=>{};this.webContents.setWindowOpenHandler=()=>{};}loadFile(){}showInactive(){this.shown=true;}setVisibleOnAllWorkspaces(){}isDestroyed(){return !!this.closed;}close(){this.closed=true;this.emit('closed');}}
 const ipc=new EventEmitter();let opens=0;const toast=new AnswerToast({BrowserWindow:Window,ipcMain:ipc,screen:{getCursorScreenPoint:()=>({x:0,y:0}),getDisplayNearestPoint:()=>({workArea:{x:0,y:0,width:1440,height:900}})}},()=>opens++);
 toast.show('答案完成','答案：5');const win=toast.window;win.webContents.emit('did-finish-load');assert.equal(win.shown,true);assert.equal(win.options.focusable,false);
 ipc.emit('ce:toast-action',{sender:{},senderFrame:{}},'open');assert.equal(opens,0);
 ipc.emit('ce:toast-action',{sender:win.webContents,senderFrame:win.webContents.mainFrame},'open');assert.equal(opens,1);assert.equal(win.closed,true);
});
test('notification preferences place and size the panel and pin cancels auto-dismiss',()=>{
 class Window extends EventEmitter{constructor(options){super();this.options=options;this.webContents=new EventEmitter();this.webContents.mainFrame={};this.webContents.send=()=>{};this.webContents.setWindowOpenHandler=()=>{};}loadFile(){}showInactive(){}setVisibleOnAllWorkspaces(){}isDestroyed(){return !!this.closed;}close(){this.closed=true;this.emit('closed');}}
 const ipc=new EventEmitter(),toast=new AnswerToast({BrowserWindow:Window,ipcMain:ipc,screen:{getCursorScreenPoint:()=>({x:0,y:0}),getDisplayNearestPoint:()=>({workArea:{x:-1920,y:0,width:1920,height:1080}})}},()=>{});
 toast.show('test','answer',{toastPosition:'top-left',toastDuration:10,toastFontSize:20});const win=toast.window;win.webContents.emit('did-finish-load');assert.equal(win.options.x,-1904);assert.equal(win.options.y,16);assert.ok(toast.timer);
 ipc.emit('ce:toast-action',{sender:win.webContents,senderFrame:win.webContents.mainFrame},'pin');assert.equal(toast.timer,null);toast.dismiss();
});
