'use strict';
const { listModels, probeImage } = require('./providers.cjs');
// App-generated 32 x 32 image. No user screen or personal content is sent.
const zlib = require('node:zlib');
function crc(buffer) { let c=0xffffffff; for(const byte of buffer){c^=byte;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);} return(c^0xffffffff)>>>0; }
function chunk(type,data){const t=Buffer.from(type), n=Buffer.alloc(4), c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([n,t,data,c]);}
const header=Buffer.alloc(13);header.writeUInt32BE(32);header.writeUInt32BE(32,4);header[8]=8;header[9]=2;
const pixels=Buffer.alloc(32*(1+32*3),240);for(let y=0;y<32;y++)pixels[y*97]=0;
const image=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]).toString('base64');

async function verifiedModels(input, fetchImpl = fetch, options = {}) {
  const timeoutMs=options.timeoutMs || 20000, deadline=Date.now()+timeoutMs;
  const progress=options.onProgress || (()=>{});
  progress({stage:'取得模型清單',completed:0,total:0,passed:0});
  const candidates=await listModels(input,fetchImpl,{timeoutMs:Math.min(8000,timeoutMs)});
  const queue=candidates.slice(0,options.maxModels || 12);
  const success=new Map(); let cursor=0, tested=0,completed=0,limitedByQuota=false;
  progress({stage:'開始圖片驗證',completed,total:queue.length,passed:0});
  async function worker() {
    while(cursor<queue.length && Date.now()<deadline && !limitedByQuota) {
      const model=queue[cursor++]; tested++;
      progress({stage:'傳送圖片並等待模型回覆',completed,total:queue.length,passed:success.size,model:model.id});
      try {
        const started=Date.now();
        await probeImage({...input,model:model.id,image,mimeType:'image/png'},fetchImpl,Math.max(1,Math.min(options.probeTimeoutMs || 6000,deadline-Date.now())));
        if(Date.now()<=deadline) success.set(model.id,Date.now()-started);
      } catch(error) { if(error.retryAfterMs){limitedByQuota=true;options.onRateLimit?.(error);} }
      completed++;
      progress({stage:'驗證模型',completed,total:queue.length,passed:success.size});
    }
  }
  await Promise.all(Array.from({length:Math.min(3,queue.length)},worker));
  return { models:candidates.filter(m=>success.has(m.id)).map(m=>({...m,latencyMs:success.get(m.id)})), tested,total:candidates.length, limited:tested<candidates.length,limitedByQuota };
}
module.exports={verifiedModels};
