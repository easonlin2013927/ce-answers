const {test}=require('node:test'),assert=require('node:assert/strict');
const {listModels,answerImage}=require('../electron/providers.cjs');
test('FreeAI uses freeai.com model endpoint and prioritizes declared vision models',async()=>{
 const models=await listModels({provider:'freeai',key:'private-token'},async(url,options)=>{
  assert.equal(url,'https://www.freeai.com/api/v1/models');assert.equal(options.headers.Authorization,'Bearer private-token');
  return{ok:true,json:async()=>({data:[{id:'auto/chat:free',name:'Auto Chat'},{id:'text-only',capabilities:{vision:false}},{id:'tool-selector',capabilities:{vision:true,tool_selection_only:true}},{id:'org/vision:free',name:'Vision Free',capabilities:{vision:true}}]})};
 });
 assert.deepEqual(models,[{id:'org/vision:free',name:'Vision Free'},{id:'auto/chat:free',name:'Auto Chat'}]);
});
test('FreeAI sends image data and auth token only to its documented completion endpoint',async()=>{
 const result=await answerImage({provider:'freeai',key:'private-token',model:'org/vision:free',image:'aW1hZ2U='},async(url,options)=>{
  assert.equal(url,'https://www.freeai.com/api/v1/chat/completions');assert.equal(options.headers.Authorization,'Bearer private-token');
  const body=JSON.parse(options.body);assert.equal(body.model,'org/vision:free');assert.equal(body.messages[0].content[1].image_url.url,'data:image/jpeg;base64,aW1hZ2U=');assert.equal(body.stream,false);assert.ok(!options.body.includes('private-token'));
  return{ok:true,json:async()=>({choices:[{message:{content:'答案：5'}}]})};
 });assert.equal(result,'答案：5');
});
