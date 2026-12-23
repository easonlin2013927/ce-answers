const {test}=require('node:test');const assert=require('node:assert/strict');
const {requestScreenPermission}=require('../electron/screen-permission.cjs');
test('previously denied screen permission opens settings instead of silently doing nothing',async()=>{
 let opened=0,captures=0;const result=await requestScreenPermission({status:()=> 'denied',capture:async()=>captures++,openSettings:async()=>opened++});
 assert.equal(opened,1);assert.equal(captures,0);assert.equal(result.status,'denied');assert.match(result.message,/系統設定/);
});
test('first request triggers OS capture consent and reports the actual new status',async()=>{
 let state='not-determined';const result=await requestScreenPermission({status:()=>state,capture:async()=>{state='granted';},openSettings:async()=>{throw new Error('should not open');}});assert.equal(result.status,'granted');
});

test('capture rejection still opens permission settings and offers restart guidance',async()=>{
 let opened=0;const result=await requestScreenPermission({status:()=> 'not-determined',capture:async()=>{throw new Error('native capture refused');},openSettings:async()=>opened++});
 assert.equal(opened,1);assert.equal(result.status,'not-determined');assert.match(result.message,/重新啟動/);
});
