'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
class HistoryStore {
  constructor(directory,crypto){this.directory=directory;this.crypto=crypto;}
  file(id,suffix){if(typeof id!=='string'||!/^\d{13}-[a-f0-9-]{36}$/.test(id))throw new Error('紀錄編號無效。');return path.join(this.directory,id+suffix);}
  write(file,value){if(!this.crypto.isEncryptionAvailable())throw new Error('系統加密服務無法使用，回答紀錄尚未保存。');const bytes=this.crypto.encryptString(JSON.stringify(value));fs.mkdirSync(this.directory,{recursive:true});fs.writeFileSync(file+'.tmp',bytes,{mode:0o600});fs.renameSync(file+'.tmp',file);}
  read(file){if(!this.crypto.isEncryptionAvailable())throw new Error('無法解密回答紀錄。');return JSON.parse(this.crypto.decryptString(fs.readFileSync(file)));}
  add(input){
    const id=Date.now()+'-'+randomUUID(),record={id,createdAt:new Date().toISOString(),answer:String(input.answer),provider:String(input.provider),model:String(input.model)};
    if(input.timings)record.timings=input.timings;
    record.favorite=false;record.kind=input.kind==='hint'?'hint':'answer';if(input.parentId)record.parentId=input.parentId;
    const imageFile=this.file(id,'.image');
    this.write(imageFile,String(input.image));
    try{this.write(this.file(id,'.record'),record);}catch(error){try{fs.unlinkSync(imageFile);}catch{}throw error;}
    return record;
  }
  list(offset=0){
    const options=typeof offset==='object'&&offset!==null?offset:{};offset=options.offset??(typeof offset==='number'?offset:0);
    if(!Number.isInteger(offset)||offset<0)throw new Error('紀錄分頁無效。');
    if(!fs.existsSync(this.directory))return{items:[],total:0,offset};
    const files=fs.readdirSync(this.directory).filter(f=>/^\d{13}-[a-f0-9-]{36}\.record$/.test(f)).sort().reverse();
    const query=String(options.query||'').slice(0,200).toLocaleLowerCase();
    const matches=files.map(file=>{const id=file.slice(0,-7);try{const r=this.read(this.file(id,'.record'));return{id,createdAt:r.createdAt,provider:r.provider,model:r.model,favorite:!!r.favorite,kind:r.kind||'answer',preview:r.answer.slice(0,140),search:r.answer.toLocaleLowerCase()};}catch{return{id,preview:'無法讀取此紀錄，原始檔仍保留。',error:true,search:''};}}).filter(r=>(!options.favoritesOnly||r.favorite)&&(!query||r.search.includes(query)||String(r.model||'').toLowerCase().includes(query)));
    return {items:matches.slice(offset,offset+30).map(({search,...item})=>item),total:matches.length,offset};
  }
  favorite(id,value){if(typeof value!=='boolean')throw new Error('收藏設定無效。');const file=this.file(id,'.record'),record=this.read(file);record.favorite=value;this.write(file,record);return value;}
  stats(){
    if(!fs.existsSync(this.directory))return[];const groups=new Map();
    for(const file of fs.readdirSync(this.directory).filter(f=>/^\d{13}-[a-f0-9-]{36}\.record$/.test(f))){try{const r=this.read(path.join(this.directory,file));if(!Number.isFinite(r.timings?.aiMs))continue;const key=JSON.stringify([r.provider,r.model]),g=groups.get(key)||{provider:r.provider,model:r.model,values:[]};g.values.push(r.timings.aiMs);groups.set(key,g);}catch{}}
    return [...groups.values()].map(({values,...g})=>{values.sort((a,b)=>a-b);return{...g,count:values.length,medianMs:values[Math.floor(values.length/2)],p95Ms:values[Math.min(values.length-1,Math.ceil(values.length*.95)-1)]};}).sort((a,b)=>a.medianMs-b.medianMs);
  }
  get(id){try{const record=this.read(this.file(id,'.record'));const imageFile=this.file(id,'.image');return{...record,image:fs.existsSync(imageFile)?'data:image/jpeg;base64,'+this.read(imageFile):''};}catch{throw new Error('無法讀取這筆紀錄，請確認檔案與 系統加密服務。');}}
  remove(id){const record=this.file(id,'.record'),image=this.file(id,'.image');if(fs.existsSync(image))fs.unlinkSync(image);if(fs.existsSync(record))fs.unlinkSync(record);}
  removeAll(){
    if(!fs.existsSync(this.directory))return 0;
    const files=fs.readdirSync(this.directory).filter(name=>/^\d{13}-[a-f0-9-]{36}\.(?:record|image)(?:\.tmp)?$/.test(name));
    let count=0;
    for(const name of files){fs.unlinkSync(path.join(this.directory,name));if(name.endsWith('.record'))count++;}
    return count;
  }
}
module.exports={HistoryStore};
