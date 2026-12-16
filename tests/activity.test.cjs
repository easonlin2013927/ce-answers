const { test } = require('node:test');
const assert = require('node:assert/strict');
const { TrayActivity, makeSpinnerFrames } = require('../electron/tray-activity.cjs');
test('activity starts immediately, advances frames, and restores idle on completion', () => {
  const icons=[], tips=[]; let tick, cleared=0;
  const activity=new TrayActivity({setImage:i=>icons.push(i),setToolTip:t=>tips.push(t)},'idle',['a','b'], {setInterval:fn=>{tick=fn;return 1;},clearInterval:()=>cleared++});
  activity.start('正在擷取螢幕'); assert.equal(icons[0],'a');
  tick(); assert.equal(icons[1],'b');
  activity.phase('AI 正在解題'); assert.match(tips.at(-1),/AI/);
  activity.stop('答案已完成'); assert.equal(icons.at(-1),'idle'); assert.equal(cleared,1);
  activity.stop(); assert.equal(cleared,1);
});
test('spinner frames are distinct PNGs suitable for native tray icons', () => {
  const frames=makeSpinnerFrames();
  assert.equal(frames.length,12);assert.equal(new Set(frames.map(f=>f.toString('base64'))).size,12);
  assert.deepEqual([...frames[0].subarray(0,8)],[137,80,78,71,13,10,26,10]);
});
