const { test } = require('node:test');
const assert = require('node:assert/strict');
const { verifiedModels } = require('../electron/model-verification.cjs');
test('only successful image responses enter list; probes are bounded and parallel', async () => {
  let active = 0, peak = 0, probes = 0;
  const result = await verifiedModels({ provider: 'gemini', key: 'test-key' }, async (url, options) => {
    if (!options.method) return { ok: true, json: async () => ({ models: ['good','bad','empty','good2'].map(id => ({name:'models/'+id,supportedGenerationMethods:['generateContent']})) }) };
    probes++; active++; peak=Math.max(peak,active);
    const body=JSON.parse(options.body);
    assert.equal(body.contents[0].parts[1].inline_data.mime_type,'image/png');
    assert.ok(body.contents[0].parts[1].inline_data.data.length > 0);
    await new Promise(resolve => setTimeout(resolve,10)); active--;
    return { ok: !url.includes('/bad:'), status:400, json:async()=>({candidates:[{content:{parts:url.includes('/empty:')?[]:[{text:'OK'}]}}]}) };
  });
  assert.deepEqual(result.models.map(m=>m.id),['good','good2']);
  assert.equal(probes,4); assert.ok(peak > 1 && peak <= 3);
});
test('slow probes time out and untested models are never labelled successful', async () => {
  const result=await verifiedModels({provider:'gemini',key:'test'},async(url,options)=>{
    if (!options.method) return {ok:true,json:async()=>({models:Array.from({length:20},(_,i)=>({name:'models/m'+i,supportedGenerationMethods:['generateContent']}))})};
    return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true}));
  },{timeoutMs:60,probeTimeoutMs:15,maxModels:4});
  assert.equal(result.models.length,0); assert.ok(result.tested>0 && result.tested<=4); assert.equal(result.total,20);
});
