const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {HistoryStore}=require('../electron/history.cjs');
const crypto={isEncryptionAvailable:()=>true,encryptString:s=>Buffer.from(s).reverse(),decryptString:b=>Buffer.from(b).reverse().toString()};
test('answers and original screenshots survive restart and only explicit deletion removes them',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-history-'));
 try{
  let store=new HistoryStore(dir,crypto);const first=store.add({answer:'答案：5',provider:'custom',model:'org/vision',image:'aW1hZ2U=',timings:{captureMs:100,aiMs:1200,totalMs:1300}});
  store.add({answer:'答案：A',provider:'agnes',model:'agnes-2.5-flash',image:'aW1hZ2Uy'});
  store=new HistoryStore(dir,crypto);assert.equal(store.list().total,2);assert.equal(store.get(first.id).answer,'答案：5');assert.equal(store.get(first.id).image,'data:image/jpeg;base64,aW1hZ2U=');
  assert.ok(!fs.readFileSync(path.join(dir,first.id+'.record')).toString().includes('答案：5'));
  assert.deepEqual(store.get(first.id).timings,{captureMs:100,aiMs:1200,totalMs:1300});
  store.remove(first.id);assert.equal(new HistoryStore(dir,crypto).list().total,1);assert.throws(()=>store.get(first.id));assert.throws(()=>store.remove('../settings'));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('history refuses plaintext fallback when encryption is unavailable',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-history-'));
 try{const store=new HistoryStore(dir,{isEncryptionAvailable:()=>false});assert.throws(()=>store.add({answer:'private',image:'data'}),/加密/);assert.equal(fs.readdirSync(dir).length,0);}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('delete all removes every page, images and orphan temp files while preserving unrelated files',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-history-'));
 try{
  const store=new HistoryStore(dir,crypto);
  let first;
  for(let i=0;i<32;i++)first=store.add({answer:'answer '+i,provider:'custom',model:'vision',image:'aW1hZ2U='});
  fs.writeFileSync(path.join(dir,first.id+'.image.tmp'),'orphan');
  fs.writeFileSync(path.join(dir,'settings.json'),'keep');
  // Deletion must work even when encrypted records cannot be read.
  const locked=new HistoryStore(dir,{isEncryptionAvailable:()=>false});
  assert.equal(locked.removeAll(),32);
  assert.equal(new HistoryStore(dir,crypto).list().total,0);
  assert.deepEqual(fs.readdirSync(dir),['settings.json']);
  assert.equal(locked.removeAll(),0);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
