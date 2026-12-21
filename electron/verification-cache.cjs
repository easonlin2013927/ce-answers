const {connectionId}=require('./request-guard.cjs');
class VerificationCache{
 constructor(storage,now=Date.now){this.storage=storage;this.now=now;try{this.entries=storage?.read()||{};}catch{this.entries={};}}
 get(input){const value=this.entries[connectionId(input)];return value&&this.now()-value.verifiedAt<86400000&&this.now()>=value.verifiedAt?structuredClone({...value,cached:true}):null;}
 put(input,result){if(!result.models?.length)return;this.entries[connectionId(input)]={...structuredClone(result),verifiedAt:this.now()};this.entries=Object.fromEntries(Object.entries(this.entries).sort((a,b)=>b[1].verifiedAt-a[1].verifiedAt).slice(0,32));try{this.storage?.write(this.entries);}catch{ /* Memory cache remains available if system encryption is locked. */ }}
}
module.exports={VerificationCache};
