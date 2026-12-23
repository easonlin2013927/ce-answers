const {test}=require('node:test');const assert=require('node:assert/strict');
const {answerImage,listModels}=require('../electron/providers.cjs');
const {baseUrl}=require('../electron/provider-config.cjs');
test('old settings migrate and changing custom server drops its previous credential',()=>{
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os');const {SettingsStore,DEFAULTS}=require('../electron/settings.cjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-providers-'));const file=path.join(dir,'settings.json');
 const crypto={isEncryptionAvailable:()=>true,encryptString:s=>Buffer.from(s),decryptString:b=>b.toString()};
 try{
   const {baseUrl,allowInsecureHttp,...legacy}=DEFAULTS;fs.writeFileSync(file,JSON.stringify({version:1,settings:legacy,keys:{}}));
   const store=new SettingsStore(file,crypto);assert.equal(store.getPublic().warning,'');assert.equal(store.getPublic().baseUrl,'');
   store.save({...DEFAULTS,provider:'custom',baseUrl:'http://localhost:8000/v1',apiKey:'private-server-key'});
   assert.equal(store.getKey('custom'),'private-server-key');
   store.save({...DEFAULTS,provider:'custom',baseUrl:'http://localhost:9000/v1'});assert.equal(store.getKey('custom'),'');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('Agnes uses official gateway and only supplies probe candidates if model listing is unavailable',async()=>{
 const candidates=await listModels({provider:'agnes',key:'test-key'},async(url)=>{assert.equal(url,'https://apihub.agnes-ai.com/v1/models');return{ok:false,status:404};});
 assert.ok(candidates.some(m=>m.id==='agnes-2.5-flash'));
 assert.equal(await answerImage({provider:'agnes',model:'agnes-2.5-flash',key:'test-key',image:'aW1hZ2U='},async(url,options)=>{assert.equal(url,'https://apihub.agnes-ai.com/v1/chat/completions');assert.equal(options.headers.Authorization,'Bearer test-key');return{ok:true,json:async()=>({choices:[{message:{content:'OK'}}]})};}),'OK');
});
test('local OpenAI-compatible vision works without a key and with slash model IDs',async()=>{
 const input={provider:'custom',baseUrl:'http://127.0.0.1:11434/v1',model:'org/vision:latest',key:'',image:'aW1hZ2U='};
 assert.equal(await answerImage(input,async(url,options)=>{assert.equal(url,input.baseUrl+'/chat/completions');assert.equal(options.headers.Authorization,undefined);assert.equal(JSON.parse(options.body).messages[0].content[1].image_url.url,'data:image/jpeg;base64,aW1hZ2U=');return{ok:true,json:async()=>({choices:[{message:{content:'答案：5'}}]})};}),'答案：5');
});
test('compatible provider models are not restricted to OpenAI naming',async()=>{
 const models=await listModels({provider:'mistral',key:'test'},async(url)=>{assert.equal(url,'https://api.mistral.ai/v1/models');return{ok:true,json:async()=>({data:[{id:'pixtral-test'},{id:'org/vision-instruct'}]})};});assert.deepEqual(models.map(m=>m.id),['pixtral-test','org/vision-instruct']);
});
test('custom endpoint rejects credentials, non-http protocols and unacknowledged public HTTP',()=>{
 for(const url of ['file:///test','https://key@example.com/v1','https://example.com/v1?key=test','http://example.com/v1'])assert.throws(()=>baseUrl({provider:'custom',baseUrl:url}));
 assert.equal(baseUrl({provider:'custom',baseUrl:'http://192.168.1.8:8000/v1/'}),'http://192.168.1.8:8000/v1');
});
test('public DNS names beginning with private IP digits still require explicit HTTP consent',()=>{
 const {baseUrl}=require('../electron/provider-config.cjs');
 for(const host of ['10.attacker.example','127.attacker.example','192.168.attacker.example','172.16.attacker.example'])assert.throws(()=>baseUrl({provider:'custom',baseUrl:`http://${host}/v1`}),/HTTPS/);
});
