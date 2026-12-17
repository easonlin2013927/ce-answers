import {useEffect,useState} from 'react';
export default function MacPermissions(){
 const [status,setStatus]=useState('讀取中'),[message,setMessage]=useState('');
 async function refresh(){const r=await window.ce?.call('getScreenPermission');if(r?.ok)setStatus(r.data);else setMessage(r?.error || '無法確認螢幕權限。');}
 useEffect(()=>{void refresh();},[]);
 return <section className="card"><h2>Mac 螢幕錄製權限</h2><p className="muted">{status==='granted'?'已允許擷取螢幕。':'請到系統設定 → 隱私權與安全性 → 螢幕與系統音訊錄製（或螢幕錄製），啟用 ce-answers。授權後可能需要結束並重開程式。'}</p><div style={{display:'flex',gap:10}}><button className="primary" onClick={()=>void window.ce?.call('requestScreenPermission').then(r=>{if(r.ok)setStatus(r.data);else setMessage(r.error || '無法請求權限。');})}>請求螢幕錄製權限</button><button className="secondary" onClick={()=>void window.ce?.call('openScreenPermission').then(r=>{if(!r.ok)setMessage(r.error || '無法開啟設定。');})}>開啟螢幕錄製設定</button><button className="secondary" onClick={()=>void refresh()}>重新檢查權限</button></div>{message&&<p role="status">{message}</p>}</section>;
}
