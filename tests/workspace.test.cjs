const {test}=require('node:test'),assert=require('node:assert/strict');
test('selection maps reverse drag and scaled display without leaving captured image',()=>{
 const {cropRect}=require('../electron/selection.cjs');
 assert.deepEqual(cropRect({x1:90,y1:80,x2:10,y2:20},{width:100,height:100},{width:200,height:100}),{x:20,y:20,width:160,height:60});
 assert.throws(()=>cropRect({x1:1,y1:1,x2:1,y2:1},{width:100,height:100},{width:200,height:100}));
 assert.throws(()=>cropRect({x1:NaN,y1:1,x2:50,y2:50},{width:100,height:100},{width:200,height:100}));
});
test('quota cooldown blocks repeated attempts and clears at server retry deadline',async()=>{
 const {RequestGuard}=require('../electron/request-guard.cjs');let now=0,calls=0;
 const guard=new RequestGuard(()=>now);const input={provider:'gemini',key:'secret'};
 await assert.rejects(guard.run(input,async()=>{calls++;throw Object.assign(new Error('limited'),{retryAfterMs:12000});}));
 await assert.rejects(guard.run(input,async()=>{calls++;}),/12/);assert.equal(calls,1);
 now=12001;await guard.run(input,async()=>calls++);assert.equal(calls,2);
});
test('verified cache is isolated by credentials, expires and does not return mutable entries',()=>{
 const {VerificationCache}=require('../electron/verification-cache.cjs');let now=1000;
 const cache=new VerificationCache(undefined,()=>now);const input={provider:'gemini',key:'secret'};
 cache.put(input,{models:[{id:'vision'}],tested:1,total:1});
 assert.equal(cache.get({...input,key:'other'}),null);cache.get(input).models.pop();assert.equal(cache.get(input).models.length,1);
 now+=24*60*60*1000+1;assert.equal(cache.get(input),null);
});
