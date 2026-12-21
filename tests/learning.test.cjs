const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {HistoryStore}=require('../electron/history.cjs');const crypto={isEncryptionAvailable:()=>true,encryptString:s=>Buffer.from(s).reverse(),decryptString:b=>Buffer.from(b).reverse().toString()};
test('search and favorites filter all pages, survive reopen, and statistics follow deletion',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-learning-'));try{
 const store=new HistoryStore(dir,crypto);let first;
 for(let i=0;i<32;i++){const record=store.add({answer:i===0?'稀有搜尋字串':'answer '+i,provider:'custom',model:'vision',image:'aW1hZ2U=',timings:{aiMs:100+i,captureMs:1,totalMs:101+i}});if(i===0)first=record;}
 store.favorite(first.id,true);const reopened=new HistoryStore(dir,crypto);assert.equal(reopened.list({query:'稀有搜尋字串'}).total,1);assert.equal(reopened.list({favoritesOnly:true}).items[0].id,first.id);assert.equal(reopened.stats()[0].count,32);
 reopened.remove(first.id);assert.equal(reopened.list({favoritesOnly:true}).total,0);assert.equal(reopened.stats()[0].count,31);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('practice mode requests only a hint and follow-up includes original image and question',async()=>{
 const {answerImage}=require('../electron/providers.cjs');const input={provider:'openai',key:'key',model:'gpt-4.1-mini',image:'aW1hZ2U='};let body;
 const fetch=async(_url,options)=>{body=JSON.parse(options.body);return{ok:true,json:async()=>({output:[{content:[{type:'output_text',text:'提示：移項'}]}]})};};
 await answerImage({...input,mode:'hint'},fetch);assert.match(body.input[0].content[0].text,/不揭露/);assert.doesNotMatch(body.input[0].content[0].text,/第一行直接寫/);
 await answerImage({...input,mode:'followup',question:'為什麼移項？'},fetch);assert.match(body.input[0].content[0].text,/為什麼移項/);assert.match(body.input[0].content[1].image_url,/aW1hZ2U=/);
});
test('update prompts are sequential, do not act on Later, and ask again before install',async()=>{
 const {UpdatePrompts}=require('../electron/update-prompts.cjs');let downloads=0,installs=0,dialogs=0;
 const prompts=new UpdatePrompts({dialog:{showMessageBox:async()=>{dialogs++;return{response:1};}},enabled:()=>true,download:async()=>downloads++,install:async()=>installs++,onError:()=>{}});
 prompts.changed({status:'available',version:'2'});prompts.changed({status:'available',version:'2'});await prompts.queue;assert.equal(dialogs,1);assert.equal(downloads,0);assert.equal(installs,0);
 prompts.dialog.showMessageBox=async()=>({response:0});prompts.changed({status:'available',version:'3'});await prompts.queue;assert.equal(downloads,1);assert.equal(installs,0);prompts.changed({status:'ready',version:'3'});await prompts.queue;assert.equal(installs,1);
});
