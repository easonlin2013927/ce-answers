import {useEffect,useState} from 'react';
type Stat={provider:string;model:string;count:number;medianMs:number;p95Ms:number};
export default function ModelStats(){
 const [rows,setRows]=useState<Stat[]>([]),[error,setError]=useState('');
 useEffect(()=>{let active=true;window.ce?.call('getModelStats').then(r=>{if(!active)return;if(r.ok)setRows(r.data);else setError(r.error||'無法讀取統計。');});return()=>{active=false;};},[]);
 return <section className="card"><h2>模型速度比較</h2><p className="muted">依本機回答紀錄中的 AI 等待時間排序，不額外發出 API 請求。題目、模式與網路不同，不能視為公平模型評測。</p>{error&&<p>{error}</p>}{!rows.length?<p className="muted">取得回答後即可累積統計；刪除紀錄也會移除此筆統計。</p>:<div className="table-scroll"><table><thead><tr><th>供應商／模型</th><th>樣本</th><th>中位數</th><th>95 百分位</th></tr></thead><tbody>{rows.map(r=><tr key={r.provider+'/'+r.model}><td>{r.provider}<br/>{r.model}</td><td>{r.count}</td><td>{(r.medianMs/1000).toFixed(1)} 秒</td><td>{(r.p95Ms/1000).toFixed(1)} 秒</td></tr>)}</tbody></table></div>}</section>;
}
