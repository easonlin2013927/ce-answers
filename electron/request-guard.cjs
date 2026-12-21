const {createHash}=require('node:crypto');
function connectionId(input){return createHash('sha256').update(JSON.stringify([input.provider,input.baseUrl||'',input.key||''])).digest('hex');}
class RequestGuard{
 constructor(now=Date.now){this.now=now;this.deadlines=new Map();this.active=new Set();}
 remaining(input){return Math.max(0,(this.deadlines.get(connectionId(input))||0)-this.now());}
 block(input,error){if(error.retryAfterMs)this.deadlines.set(connectionId(input),this.now()+Math.min(86400000,Math.max(1000,error.retryAfterMs)));}
 async run(input,action){const id=connectionId(input),wait=this.remaining(input);
  if(wait)throw Object.assign(new Error(`供應商限流中，請等待 ${Math.ceil(wait/1000)} 秒再試；每日額度不足時需等待供應商重設。`),{retryAfterMs:wait});
  if(this.active.has(id))throw new Error('此供應商已有請求進行中，請稍候。');
  this.active.add(id);try{return await action();}catch(error){this.block(input,error);throw error;}finally{this.active.delete(id);}
 }
}
module.exports={RequestGuard,connectionId};
