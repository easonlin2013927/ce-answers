const {test}=require('node:test'),assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const {selectRegion}=require('../electron/selection.cjs');

test('selection renderer crash rejects and releases its listener and window',async()=>{
 let overlay;
 class Window extends EventEmitter{
  constructor(){super();overlay=this;this.webContents=new EventEmitter();this.webContents.mainFrame={};}
  loadFile(){return Promise.resolve();}isDestroyed(){return !!this.closed;}close(){this.closed=true;this.emit('closed');}
 }
 const ipcMain=new EventEmitter(),selecting=selectRegion({BrowserWindow:Window,ipcMain},{bounds:{x:0,y:0,width:100,height:100}},{});
 overlay.webContents.emit('render-process-gone',{},{});
 const result=await Promise.race([selecting.then(()=> 'resolved',()=> 'rejected'),new Promise(r=>setTimeout(()=>r('hung'),30))]);
 assert.equal(result,'rejected');assert.equal(ipcMain.listenerCount('ce:selection'),0);assert.equal(overlay.closed,true);
});

test('capture times out without starting another native capture until the first settles',async()=>{
 const {ScreenCapture}=require('../electron/screen-capture.cjs');let finish,calls=0;
 const capture=new ScreenCapture({platform:'darwin',status:()=> 'granted',sources:()=>{calls++;return new Promise(r=>finish=r);},timeoutMs:15});
 await assert.rejects(capture.capture({id:7}),e=>e.code==='CAPTURE_TIMEOUT');
 await assert.rejects(capture.capture({id:7}),e=>e.code==='CAPTURE_BUSY');assert.equal(calls,1);
 finish([]);await new Promise(r=>setImmediate(r));
 await assert.rejects(capture.capture({id:7}),e=>e.code==='CAPTURE_TIMEOUT');assert.equal(calls,2);finish([]);
});

test('permission denial is distinct from capture failure and never starts capture',async()=>{
 const {ScreenCapture}=require('../electron/screen-capture.cjs');let calls=0;
 const capture=new ScreenCapture({platform:'darwin',status:()=> 'denied',sources:async()=>{calls++;return[];}});
 await assert.rejects(capture.capture({id:7}),e=>e.code==='SCREEN_PERMISSION'&&/重新啟動/.test(e.message));assert.equal(calls,0);
});

test('capture selects the exact external display and checks permissions again before returning pixels',async()=>{
 const {ScreenCapture}=require('../electron/screen-capture.cjs');const image={isEmpty:()=>false};let state='granted';
 const capture=new ScreenCapture({platform:'darwin',status:()=>state,sources:async()=>[{display_id:'8',thumbnail:image},{display_id:'7',thumbnail:image}]});
 assert.equal(await capture.capture({id:7}),image);
 capture.sources=async()=>{state='denied';return[{display_id:'7',thumbnail:image}];};
 await assert.rejects(capture.capture({id:7}),e=>e.code==='SCREEN_PERMISSION');
 state='granted';capture.sources=async()=>[{display_id:'8',thumbnail:image},{display_id:'9',thumbnail:image}];
 await assert.rejects(capture.capture({id:7}),e=>e.code==='CAPTURE_EMPTY');
});
