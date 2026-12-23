import {useEffect,useState} from 'react';
export default function MacPermissions({onStatusChange}:{onStatusChange?:(status:string)=>void}){
 const [status,setStatus]=useState('unknown'),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[diagnostics,setDiagnostics]=useState('');
 async function action(method:string,quiet=false){if(!quiet){setBusy(true);setMessage('');}try{
   const r=await window.ce?.call(method);if(!r?.ok)throw new Error(r?.error || '無法使用權限功能，請重新開啟程式。');
   if(typeof r.data==='string'){setStatus(r.data);onStatusChange?.(r.data);}
   else if(r.data?.status){setStatus(r.data.status);onStatusChange?.(r.data.status);}
   if(r.data?.message)setMessage(r.data.message);
   if(method==='openScreenPermission')setMessage('已開啟系統設定；允許 ce-answers 後，按「重新啟動程式」再執行本機截圖測試。關閉視窗只會隱藏程式。');
   if(method==='testScreenCapture')setMessage(`系統成功回傳 ${r.data.width} × ${r.data.height} 的螢幕圖片。本次僅在本機測試，未保存或傳送至 AI。`);
   if(method==='getDiagnostics')setDiagnostics(JSON.stringify(r.data,null,2));
 }catch(error){if(!quiet)setMessage((error as Error).message);}finally{if(!quiet)setBusy(false);}}
 useEffect(()=>{void action('getScreenPermission',true);const focus=()=>void action('getScreenPermission',true);window.addEventListener('focus',focus);return()=>window.removeEventListener('focus',focus);},[onStatusChange]);
 const labels:Record<string,string>={unknown:'正在確認權限',granted:'系統回報已允許螢幕錄製；可執行本機截圖測試。',denied:'目前程式仍未取得權限。若已勾選授權，請重新啟動程式。',restricted:'此 Mac 受到管理限制，請洽裝置管理員。','not-determined':'尚未請求權限，請按下方按鈕開始授權。'};
 return <section className="card" data-screen-permissions><h2>Mac 螢幕錄製與疑難排解</h2><p className="muted" role="status">{labels[status] || status}</p>
 <p className="muted">請先將 ce-answers 移到 Applications，再從那裡開啟。系統設定 → 隱私權與安全性 → 螢幕與系統音訊錄製（或螢幕錄製）。勾選後請完整重新啟動程式，避免沿用舊的權限狀態。</p>
 <div style={{display:'flex',gap:10,flexWrap:'wrap'}}><button className="primary" disabled={busy} onClick={()=>void action('requestScreenPermission')}>請求螢幕錄製權限</button><button className="secondary" disabled={busy} onClick={()=>void action('openScreenPermission')}>開啟螢幕錄製設定</button><button className="secondary" disabled={busy} onClick={()=>void action('getScreenPermission')}>重新檢查權限</button><button className="secondary" disabled={busy} onClick={()=>void action('restartApp')}>重新啟動程式</button><button className="secondary" disabled={busy} onClick={()=>void action('testScreenCapture')}>本機截圖測試</button><button className="secondary" disabled={busy} onClick={()=>void action('getDiagnostics')}>顯示診斷資訊</button></div>
 {busy&&<p role="status">處理中，請稍候…</p>}{message&&<p className="message" role="alert">{message}</p>}
 <p className="muted">免費版使用 ad-hoc 簽章，更新後 macOS 可能要求重新授權。若重新啟動後仍無效，請在螢幕錄製設定移除舊的 ce-answers 項目，再加入 Applications 中目前這一份程式並重新啟動。勿刪除 Keychain 或回答紀錄。</p>
 {diagnostics&&<details open><summary>本機診斷資訊（不含 API key、題目與回答）</summary><pre className="answer">{diagnostics}</pre><button className="secondary" onClick={()=>void navigator.clipboard.writeText(diagnostics).then(()=>setMessage('已複製診斷資訊，可貼至問題回報。')).catch(()=>setMessage('無法複製，請手動選取上方診斷資訊。'))}>複製診斷資訊</button></details>}</section>;
}
