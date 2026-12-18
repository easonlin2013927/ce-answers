import {useEffect,useState} from 'react';
type Item={id:string;createdAt?:string;provider?:string;model?:string;preview:string;error?:boolean};
type Record=Item & {answer:string;image:string;timings?:{captureMs:number;aiMs:number;totalMs:number}};
export default function HistoryPanel({unsaved,busy}:{unsaved:string;busy:boolean}){
 const [items,setItems]=useState<Item[]>([]),[total,setTotal]=useState(0),[offset,setOffset]=useState(0),[selected,setSelected]=useState<Record|null>(null),[message,setMessage]=useState(''),[pending,setPending]=useState(''),[loading,setLoading]=useState(false);
 async function call(method:string,input?:unknown){const r=await window.ce?.call(method,input);if(!r?.ok)throw new Error(r?.error || '無法讀取回答紀錄。');return r.data;}
 async function load(start=offset){setLoading(true);try{const data=await call('listHistory',start);setItems(data.items);setTotal(data.total);setOffset(start);setSelected(null);setPending('');}catch(e){setMessage((e as Error).message);}finally{setLoading(false);}}
 useEffect(()=>{void load(0);return window.ce?.onAnswer(value=>{if(value.text || value.cleared)void load(0);});},[]);
 async function open(id:string){setMessage('');setPending('');try{setSelected(await call('getHistory',id));}catch(e){setSelected(null);setMessage((e as Error).message);}}
 async function remove(id:string){setLoading(true);try{await call('deleteHistory',id);await load(items.length===1&&offset>0?Math.max(0,offset-30):offset);setMessage('已刪除此筆回答與題目截圖。');}catch(e){setMessage((e as Error).message);}finally{setLoading(false);}}
 async function removeAll(){setLoading(true);setMessage('');try{await call('deleteAllHistory',{confirm:true});setSelected(null);await load(0);setMessage('已全部刪除回答紀錄與題目截圖。');}catch(e){await load(0);setMessage((e as Error).message);}finally{setLoading(false);}}
 return <section><div className="card">
  <h2>回答紀錄 <span className="muted">共 {total} 筆</span></h2>
  <div className="history-actions">
   {pending==='all'?<div className="message" role="alert"><p>永久刪除全部 {total} 筆回答及題目截圖？此動作無法復原。</p><button className="secondary danger" disabled={loading||busy} onClick={()=>void removeAll()}>確認全部刪除</button><button className="secondary" disabled={loading} onClick={()=>setPending('')}>取消</button></div>:<button className="secondary danger" disabled={loading||busy||(!total&&!unsaved)} onClick={()=>setPending('all')}>全部刪除</button>}
   {busy&&<small className="muted">解題完成後即可全部刪除。</small>}
  </div>
  <p className="muted">題目截圖與回答加密保存在本機，重開程式仍會保留，直到你手動刪除。</p>
  {unsaved&&<div className="message"><strong>此回答未能保存，請先複製：</strong><pre className="answer">{unsaved}</pre></div>}
  {message&&<p role="status" className="message">{message}</p>}
  {!total&&!loading&&<p className="muted">還沒有回答紀錄。完成設定後，按快捷鍵開始解題。</p>}
  <div className="history-list">{items.map(item=><article key={item.id} className="history-row">
   <button className="history-open" disabled={loading} onClick={()=>void open(item.id)}><strong>{item.preview}</strong><small>{item.createdAt?new Date(item.createdAt).toLocaleString('zh-TW'):''} · {item.provider} · {item.model}</small></button>
   {pending===item.id?<div><span className="muted">永久刪除此回答與截圖？</span><button className="secondary" disabled={loading} onClick={()=>void remove(item.id)}>確認刪除</button><button className="secondary" disabled={loading} onClick={()=>setPending('')}>取消</button></div>:<button className="secondary" disabled={loading} onClick={()=>setPending(item.id)}>刪除</button>}
  </article>)}</div>
  {total>30&&<div className="history-pages"><button className="secondary" disabled={loading||offset===0} onClick={()=>void load(Math.max(0,offset-30))}>上一頁</button><span className="muted">{offset+1}–{Math.min(offset+30,total)} / {total}</span><button className="secondary" disabled={loading||offset+30>=total} onClick={()=>void load(offset+30)}>下一頁</button></div>}
 </div>{selected&&<div className="card"><h2>題目與回答</h2><p className="muted">{selected.createdAt?new Date(selected.createdAt).toLocaleString('zh-TW'):''} · {selected.provider} · {selected.model}</p>
  {selected.image&&<details><summary>查看原題截圖</summary><img className="history-image" src={selected.image} alt="當時的題目螢幕截圖"/></details>}
  {selected.timings&&<p className="muted">取得答案 {(selected.timings.totalMs/1000).toFixed(1)} 秒 · 擷取 {(selected.timings.captureMs/1000).toFixed(1)} 秒 · AI 等待 {(selected.timings.aiMs/1000).toFixed(1)} 秒</p>}
  <pre className="answer">{selected.answer}</pre><button className="secondary" onClick={()=>navigator.clipboard.writeText(selected.answer).then(()=>setMessage('已複製答案。')).catch(()=>setMessage('無法存取剪貼簿。'))}>複製答案</button>
 </div>}</section>;
}
