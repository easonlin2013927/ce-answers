const {test}=require('node:test'),assert=require('node:assert/strict');
test('Mac update selects compatible ZIP and rejects unrelated or unverified releases',()=>{
 const {selectAsset}=require('../electron/mac-updates.cjs');
 const asset={name:'ce-answers-0.2.0-mac-arm64.zip',size:100,browser_download_url:'https://github.com/easonlin2013927/ce-answers/releases/download/v0.2.0/ce-answers-0.2.0-mac-arm64.zip'};
 assert.equal(selectAsset({tag_name:'v0.2.0',assets:[asset]},'arm64').name,asset.name);
 assert.throws(()=>selectAsset({tag_name:'v0.2.0',assets:[asset]},'x64'));
 assert.throws(()=>selectAsset({tag_name:'v0.2.0',assets:[{...asset,browser_download_url:'https://evil.example/a.zip'}]},'arm64'));
});
test('tampered Mac update never becomes installable',async()=>{
 const {MacUpdates}=require('../electron/mac-updates.cjs');const bytes=Buffer.from('bad archive');
 const name='ce-answers-0.2.0-mac-arm64.zip';const updater=new MacUpdates('0.1.15',()=>{},{arch:'arm64',fetch:async url=>url.includes('releases/latest')?{ok:true,json:async()=>({tag_name:'v0.2.0',assets:[{name,size:bytes.length,digest:'sha256:'+'0'.repeat(64),browser_download_url:'https://github.com/easonlin2013927/ce-answers/releases/download/v0.2.0/'+name}]})}:{ok:true,body:[bytes]}});
 await updater.check();assert.equal((await updater.download()).status,'error');assert.equal(updater.bundle,null);await assert.rejects(updater.install(),/尚未/);
});
