const {test}=require('node:test');const assert=require('node:assert/strict');
const {ManualMacUpdates}=require('../electron/mac-updates.cjs');
test('free Mac updates only check version and open a manual download, never install',async()=>{
 let opened=0;const updater=new ManualMacUpdates('0.1.12',()=>{},async()=>{opened++;},async()=>({ok:true,json:async()=>({tag_name:'v0.1.13'})}));
 assert.equal((await updater.check()).status,'available');await updater.download();assert.equal(opened,1);assert.throws(()=>updater.install(),/手動/);
});
test('macOS shortcut recorder uses Command and validation accepts it',async()=>{
 const {readHotkey}=await import('../src/hotkey.mjs');const {validShortcut}=require('../electron/settings.cjs');
 assert.equal(readHotkey({key:'Enter',metaKey:true},'darwin').shortcut,'Command+Enter');assert.equal(validShortcut('Command+Enter'),true);
});
