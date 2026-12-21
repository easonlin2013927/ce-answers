const {test}=require('node:test');const assert=require('node:assert/strict');
const {MacUpdates}=require('../electron/mac-updates.cjs');
test('Mac updates require a compatible release and explicit verified download before installation',async()=>{
 let calls=0;const updater=new MacUpdates('0.1.15',()=>{},{arch:'arm64',fetch:async()=>{calls++;return{ok:true,json:async()=>({tag_name:'v0.2.0',assets:[{name:'ce-answers-0.2.0-mac-arm64.zip',size:100,browser_download_url:'https://github.com/easonlin2013927/ce-answers/releases/download/v0.2.0/ce-answers-0.2.0-mac-arm64.zip'}]})};}});
 assert.equal((await updater.check()).status,'available');assert.equal(calls,1);assert.equal(updater.state.manual,false);await assert.rejects(updater.install(),/尚未/);
});
test('macOS shortcut recorder uses Command and validation accepts it',async()=>{
 const {readHotkey}=await import('../src/hotkey.mjs');const {validShortcut}=require('../electron/settings.cjs');
 assert.equal(readHotkey({key:'Enter',metaKey:true},'darwin').shortcut,'Command+Enter');assert.equal(validShortcut('Command+Enter'),true);
});
