const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { UpdateController } = require('../electron/updates.cjs');
test('slow checks return an error promptly and late results do not overwrite it', async () => {
  const updater=new EventEmitter();let finish;
  updater.checkForUpdates=()=>new Promise(resolve=>{finish=resolve;});
  const controller=new UpdateController(updater,true,()=>{},()=>{},{checkTimeoutMs:15});
  await controller.check();assert.equal(controller.state.status,'error');assert.match(controller.state.message,/逾時/);
  updater.emit('update-available',{version:'9.0.0'});assert.equal(controller.state.status,'error');
  finish();await new Promise(resolve=>setImmediate(resolve));
});
test('updates require explicit download and install and report real progress', async () => {
  const updater=new EventEmitter(); let downloads=0,installs=0;
  updater.checkForUpdates=async()=>{};updater.downloadUpdate=async()=>{downloads++;};updater.quitAndInstall=()=>installs++;
  const controller=new UpdateController(updater,true,()=>{},()=>{});
  assert.equal(updater.autoDownload,false);assert.equal(updater.autoInstallOnAppQuit,false);
  assert.throws(()=>controller.install(),/尚未/);
  await controller.check();updater.emit('update-available',{version:'0.2.0'});
  assert.equal(downloads,0);await controller.download();assert.equal(downloads,1);
  updater.emit('download-progress',{percent:42});assert.equal(controller.state.percent,42);
  updater.emit('update-downloaded',{version:'0.2.0'});controller.install();assert.equal(installs,1);
});
