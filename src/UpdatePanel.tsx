import { useEffect, useState } from 'react';
type State={status:string;percent:number;version?:string;message?:string};
export default function UpdatePanel({version}:{version:string}){
  const [state,setState]=useState<State>({status:'idle',percent:0});
  const call=async(method:string)=>{try{const result=await window.ce?.call(method);if(!result?.ok)throw new Error(result?.error || '更新功能無法使用。');if(result.data)setState(result.data);}catch(error){setState({status:'error',percent:0,message:(error as Error).message});}};
  useEffect(()=>{void call('getUpdateState');return window.ce?.onUpdate(setState);},[]);
  const labels:Record<string,string>={idle:'手動檢查最新版本',checking:'正在檢查更新…',available:`可更新至 ${state.version}`,current:'目前已是最新版本',downloading:`正在下載 ${Math.round(state.percent)}%`,ready:'下載與驗證完成，可安裝更新',error:state.message || '更新失敗，請重試'};
  return <section className="card"><div className="section-heading"><img className="update-logo" src="./brand/logo.svg" alt="ce-answers Logo"/><div><h2>程式更新</h2><p>目前版本 {version || '讀取中'}</p></div></div><p role="status" className="muted">{labels[state.status]}</p>{state.status==='downloading' && <progress aria-label="更新下載進度" max={100} value={state.percent} style={{width:'100%',accentColor:'#80e5c0'}}/>}<div style={{display:'flex',gap:10}}>{!['checking','downloading','ready'].includes(state.status) && <button className="secondary" onClick={()=>void call('checkUpdates')}>檢查更新</button>}{state.status==='available' && <button className="primary" onClick={()=>void call('downloadUpdate')}>下載更新</button>}{state.status==='ready' && <button className="primary" onClick={()=>void call('installUpdate')}>安裝更新並重新啟動</button>}</div></section>;
}
