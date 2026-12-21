import {useEffect,useState} from 'react';
export default function QuotaNotice({provider,apiKey,baseUrl,allowInsecureHttp}:{provider:string;apiKey:string;baseUrl:string;allowInsecureHttp:boolean}){
 const [remaining,setRemaining]=useState(0);
 useEffect(()=>{let active=true;const check=async()=>{const r=await window.ce?.call('getQuotaState',{provider,apiKey,baseUrl,allowInsecureHttp}).catch(()=>null);if(active&&r?.ok)setRemaining(Math.ceil(r.data.remainingMs/1000));};void check();const timer=setInterval(()=>void check(),1000);return()=>{active=false;clearInterval(timer);};},[provider,apiKey,baseUrl,allowInsecureHttp]);
 return remaining>0?<div className="message" role="status">供應商暫時限流，預估等待：{remaining} 秒後可再試。程式不會自動重送；若每日額度不足，仍需等待供應商重設。</div>:null;
}
