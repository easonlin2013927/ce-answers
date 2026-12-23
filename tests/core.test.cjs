const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { answerImage, testConnection } = require('../electron/providers.cjs');
const { SettingsStore, validateSettings, DEFAULTS } = require('../electron/settings.cjs');
const input = { provider: 'openai', model: 'test-model', key: 'secret-key', image: 'aW1hZ2U=' };
const response = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
test('interactive answer requests stop at the configured deadline', async () => {
  await assert.rejects(answerImage(input, async (_, options) => new Promise((resolve,reject) => {
    options.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }), { timeoutMs: 10 }), /逾時/);
});
test('fast answer asks for concise output and only adjusts supported reasoning models',async()=>{
 for(const [model,effort] of [['gpt-5','low'],['gpt-5-mini','low'],['gpt-4.1-mini',undefined],['gpt-5-pro',undefined]]){
  await answerImage({...input,model},async(_url,options)=>{
   const body=JSON.parse(options.body);
   assert.match(body.input[0].content[0].text,/只列答案/);
   assert.equal(body.reasoning?.effort,effort);
   assert.equal(body.input[0].content[1].detail,'high');
   return response({output:[{content:[{type:'output_text',text:'答案：5'}]}]});
  });
 }
 await answerImage({...input,fastAnswers:false},async(_url,options)=>{
  assert.match(JSON.parse(options.body).input[0].content[0].text,/三個簡短步驟/);
  return response({output:[{content:[{type:'output_text',text:'答案：5'}]}]});
 });
});
test('older settings enable fast answers without losing existing preferences',()=>{
 const {fastAnswers,...older}=DEFAULTS;
 assert.equal(validateSettings(older).fastAnswers,true);
 assert.equal(validateSettings({...older,fastAnswers:false}).fastAnswers,false);
 assert.throws(()=>validateSettings({...older,fastAnswers:'yes'}));
});
test('Gemini uses minimal or low thinking only for known compatible models in fast mode',async()=>{
 for(const [model,thinking] of [['gemini-3-flash-preview',{thinkingLevel:'MINIMAL'}],['gemini-3.1-pro-preview',{thinkingLevel:'LOW'}],['gemini-2.5-flash',{thinkingBudget:0}],['gemini-unknown',undefined]]){
  let config;
  await answerImage({...input,provider:'gemini',model},async(_url,options)=>{
   config=JSON.parse(options.body).generationConfig;
   return response({candidates:[{content:{parts:[{text:'答案：5'}]}}]});
  });
  assert.deepEqual(config.thinkingConfig,thinking);
 }
 let config;
 await answerImage({...input,provider:'gemini',model:'gemini-3-flash-preview',fastAnswers:false},async(_url,options)=>{
  config=JSON.parse(options.body).generationConfig;
  return response({candidates:[{content:{parts:[{text:'答案：5'}]}}]});
 });
 assert.equal(config.thinkingConfig,undefined);
});
test('fetch available Gemini models filters unsupported methods and follows pagination', async () => {
  const { listModels } = require('../electron/providers.cjs');
  let calls = 0;
  const models = await listModels({ provider: 'gemini', key: input.key }, async (url, options) => {
    assert.equal(options.headers['x-goog-api-key'], input.key);
    assert.ok(!url.includes(input.key));
    if (++calls === 1) return response({ models: [{ name: 'models/gemini-test', displayName: 'Gemini Test', supportedGenerationMethods: ['generateContent'] }, { name: 'models/embedding', supportedGenerationMethods: ['embedContent'] }], nextPageToken: 'next' });
    assert.ok(url.includes('pageToken=next'));
    return response({ models: [{ name: 'models/gemini-second', supportedGenerationMethods: ['generateContent'] }] });
  });
  assert.deepEqual(models.map(m => m.id), ['gemini-test', 'gemini-second']);
});
test('Gemini error diagnostics distinguish bad keys and unavailable models without echoing payloads', async () => {
  await assert.rejects(testConnection({ ...input, provider: 'gemini' }, async () => response({ error: { details: [{ reason: 'API_KEY_INVALID' }], message: input.key } }, 400)), /金鑰無效/);
  await assert.rejects(testConnection({ ...input, provider: 'gemini' }, async () => response({}, 404)), /模型不存在/);
});
test('Gemini connection check accepts an exhausted thinking budget as successful connectivity', async () => {
  assert.equal(await testConnection({ ...input, provider: 'gemini' }, async () => response({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [] } }] })), true);
});

test('OpenAI sends screenshot to Responses API and extracts text', async () => {
  const result = await answerImage(input, async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    assert.equal(options.headers.Authorization, 'Bearer secret-key');
    const body = JSON.parse(options.body);
    assert.equal(body.input[0].content[1].image_url, 'data:image/jpeg;base64,aW1hZ2U=');
    return response({ output: [{ content: [{ type: 'output_text', text: '答案：B' }] }] });
  });
  assert.equal(result, '答案：B');
});
test('Gemini sends inline image without putting key in URL', async () => {
  assert.equal(await answerImage({ ...input, provider: 'gemini' }, async (url, options) => {
    assert.ok(!url.includes(input.key));
    assert.equal(options.headers['x-goog-api-key'], input.key);
    assert.equal(JSON.parse(options.body).contents[0].parts[1].inline_data.data, input.image);
    return response({ candidates: [{ content: { parts: [{ text: '答案：42' }] } }] });
  }), '答案：42');
});
test('Claude sends a base64 image and combines text blocks', async () => {
  assert.equal(await answerImage({ ...input, provider: 'claude' }, async (url, options) => {
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    assert.equal(JSON.parse(options.body).messages[0].content[1].source.media_type, 'image/jpeg');
    return response({ content: [{ type: 'text', text: '答案：A' }, { type: 'text', text: '原因' }] });
  }), '答案：A\n原因');
});
test('untrusted provider errors never expose keys or response bodies', async () => {
  for (const [status, pattern] of [[401, /API key/], [429, /額度|頻率/], [500, /供應商/]]) {
    await assert.rejects(answerImage(input, async () => response({ error: input.key }, status)), error => {
      assert.match(error.message, pattern);
      return !error.message.includes(input.key);
    });
  }
  await assert.rejects(answerImage(input, async () => { throw new Error('network secret-key'); }), /網路/);
});
test('empty answers and refusal are surfaced rather than reported as success', async () => {
  await assert.rejects(answerImage(input, async () => response({ output: [] })), /沒有回傳/);
  await assert.rejects(answerImage({ ...input, provider: 'wrong' }), /供應商/);
});
test('test connection never sends a screenshot', async () => {
  assert.equal(await testConnection(input, async (url, options) => {
    assert.ok(!options.body.includes('image/jpeg'));
    return response({ output: [{ content: [{ type: 'output_text', text: 'OK' }] }] });
  }), true);
});
test('settings reject malformed and unsafe values', () => {
  assert.equal(validateSettings(DEFAULTS).shortcut, 'Control+Enter');
  for (const patch of [{ consent: 'true' }, { provider: 'wrong' }, { model: '../bad' }, { shortcut: 'Enter' }, { autoLaunch: 1 }]) {
    assert.throws(() => validateSettings({ ...DEFAULTS, ...patch }));
  }
});
test('settings encrypt per-provider keys and omit all secrets from public state', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ce-answers-test-'));
  const crypto = { isEncryptionAvailable: () => true, encryptString: value => Buffer.from('encrypted:' + value), decryptString: value => value.toString().slice(10) };
  try {
    const file = path.join(dir, 'settings.json');
    const store = new SettingsStore(file, crypto);
    store.save({ ...DEFAULTS, apiKey: input.key });
    assert.equal(store.getKey('openai'), input.key);
    assert.equal(store.getPublic().hasKey, true);
    assert.ok(!JSON.stringify(store.getPublic()).includes(input.key));
    assert.ok(!fs.readFileSync(file, 'utf8').includes(input.key));
    store.save({ ...DEFAULTS, provider: 'gemini', model: 'gemini-2.5-flash', apiKey: 'second-key' });
    const reopened = new SettingsStore(file, crypto);
    assert.equal(reopened.getKey('openai'), input.key);
    assert.equal(reopened.getKey('gemini'), 'second-key');
    assert.equal(reopened.getPublic().consent, false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('unavailable encryption fails closed and unsuccessful writes keep old settings', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ce-answers-test-'));
  try {
    const store = new SettingsStore(path.join(dir, 'settings.json'), { isEncryptionAvailable: () => false });
    assert.throws(() => store.save({ ...DEFAULTS, apiKey: 'test' }), /加密/);
    assert.equal(store.getPublic().hasKey, false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('unreadable saved credentials are preserved and cannot pass setup as usable',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ce-keychain-test-'));let locked=false;
 const crypto={isEncryptionAvailable:()=>true,encryptString:s=>Buffer.from(s),decryptString:b=>{if(locked)throw new Error('Keychain denied');return b.toString();}};
 try{
  const file=path.join(dir,'settings.json'),store=new SettingsStore(file,crypto);store.save({...DEFAULTS,apiKey:'old-key',consent:true,setupComplete:true});const before=fs.readFileSync(file,'utf8');locked=true;
  const reopened=new SettingsStore(file,crypto);assert.equal(reopened.getPublic().hasKey,false);assert.match(reopened.getPublic().warning,/金鑰|Keychain/);
  assert.throws(()=>reopened.save({...reopened.settings,toastFontSize:18}),/金鑰|Keychain/);assert.equal(fs.readFileSync(file,'utf8'),before);
  locked=false;assert.equal(reopened.getKey('openai'),'old-key');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
