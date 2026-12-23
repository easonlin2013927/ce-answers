function captureError(code,message){return Object.assign(new Error(message),{code});}
function permissionError(status){return captureError('SCREEN_PERMISSION',status==='restricted'?'此 Mac 的螢幕錄製受到管理限制，請洽裝置管理員。':'目前執行中的 ce-answers 尚未取得螢幕錄製權限。若你已在系統設定授權，請完整重新啟動程式，再執行本機截圖測試；關閉視窗不等於結束程式。');}
class ScreenCapture{
 constructor({platform,status,sources,timeoutMs=10000}){Object.assign(this,{platform,status,sources,timeoutMs});this.pending=null;}
 async capture(display){
  if(this.pending)throw captureError('CAPTURE_BUSY','前一次系統截圖仍未結束，請稍後再試；持續無回應時請重新啟動程式。');
  if(this.platform==='darwin'&&['denied','restricted'].includes(this.status()))throw permissionError(this.status());
  let timer;
  const pending=Promise.resolve().then(()=>this.sources({types:['screen'],thumbnailSize:{width:1920,height:1080},fetchWindowIcons:false}));
  this.pending=pending;
  pending.then(()=>{if(this.pending===pending)this.pending=null;},()=>{if(this.pending===pending)this.pending=null;});
  try{
   const sources=await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>reject(captureError('CAPTURE_TIMEOUT','系統擷取螢幕逾時，未傳送圖片。請重新啟動程式後執行本機截圖測試。')),this.timeoutMs);})]);
   if(this.platform==='darwin'&&this.status()!=='granted')throw permissionError(this.status());
   const source=sources.find(s=>s.display_id===String(display.id))||(sources.length===1?sources[0]:null);
   if(!source||source.thumbnail.isEmpty())throw captureError('CAPTURE_EMPTY','無法取得這個螢幕的圖片，未傳送至 AI。請確認顯示器仍連接，並執行本機截圖測試。');
   return source.thumbnail;
  }catch(error){
   if(error.code?.startsWith('CAPTURE_')||error.code==='SCREEN_PERMISSION')throw error;
   if(this.platform==='darwin'&&this.status()!=='granted')throw permissionError(this.status());
   throw captureError('CAPTURE_FAILED','系統無法擷取螢幕，未傳送圖片。請重新啟動程式後執行本機截圖測試。');
  }finally{clearTimeout(timer);}
 }
}
module.exports={ScreenCapture};
