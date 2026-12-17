import {useEffect,useState} from 'react';
export default function MacPermissions({onStatusChange}:{onStatusChange?:(status:string)=>void}){
 const [status,setStatus]=useState('unknown'),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function action(method:string){setBusy(true);setMessage('');try{
   const r=await window.ce?.call(method);if(!r?.ok)throw new Error(r?.error || '無法使用權限功能，請重新開啟程式。');
   if(typeof r.data==='string'){setStatus(r.data);onStatusChange?.(r.data);}
   else if(r.data?.status){setStatus(r.data.status);onStatusChange?.(r.data.status);}
   if(r.data?.message)setMessage(r.data.message);
   if(method==='openScreenPermission')setMessage('已開啟系統設定；允許 ce-answers 後回到此處重新檢查。若系統要求，請結束並重開程式。');
 }catch(error){setMessage((error as Error).message);}finally{setBusy(false);}}
 useEffect(()=>{void action('getScreenPermission');const focus=()=>void action('getScreenPermission');window.addEventListener('focus',focus);return()=>window.removeEventListener('focus',focus);},[onStatusChange]);
 const labels:Record<string,string>={unknown:'正在確認權限',granted:'已允許擷取螢幕，可以完成設定。',denied:'尚未允許：請到系統設定啟用 ce-answers 的螢幕錄製。',restricted:'此 Mac 受到管理限制，請洽裝置管理員。','not-determined':'尚未請求權限，請按下方按鈕開始授權。'};
 return <section className="card" data-screen-permissions><h2>Mac 螢幕錄製權限</h2><p className="muted" role="status">{labels[status] || status}</p><p className="muted">系統設定 → 隱私權與安全性 → 螢幕與系統音訊錄製（或螢幕錄製）。授權後可能需要結束並重開程式。</p><div style={{display:'flex',gap:10,flexWrap:'wrap'}}><button className="primary" disabled={busy} onClick={()=>void action('requestScreenPermission')}>{busy?'處理中…':'請求螢幕錄製權限'}</button><button className="secondary" disabled={busy} onClick={()=>void action('openScreenPermission')}>開啟螢幕錄製設定</button><button className="secondary" disabled={busy} onClick={()=>void action('getScreenPermission')}>重新檢查權限</button></div>{message&&<p className="message" role="alert">{message}</p>}</section>;
}