'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { PROVIDERS, baseUrl, validModel } = require('./provider-config.cjs');

const DEFAULTS = Object.freeze({ shortcut: 'Control+Enter', provider: 'openai', model: 'gpt-4.1-mini', fastAnswers: true, captureMode:'screen',practiceMode:false,toastPosition:'bottom-right',toastFontSize:14,toastDuration:15,autoCheckUpdates:true, autoLaunch: false, consent: false, setupComplete: false, baseUrl: '', allowInsecureHttp: false });
function validShortcut(value) {
  if (typeof value !== 'string' || value.length > 80) return false;
  const parts = value.split('+');
  const key = parts.pop();
  return parts.length > 0 && parts.length < 4 && new Set(parts).size === parts.length && parts.every(p => ['Control', 'Alt', 'Shift', 'Super', 'Command'].includes(p)) && parts.some(p => p !== 'Shift') && /^(?:[A-Z0-9]|Enter|Space|F(?:[1-9]|1[0-9]|2[0-4])|Up|Down|Left|Right)$/.test(key);
}
function validateSettings(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('設定格式無效。');
  input={...DEFAULTS,...input,fastAnswers:input.fastAnswers ?? true,baseUrl:input.baseUrl ?? '',allowInsecureHttp:input.allowInsecureHttp ?? false};
  if(!['screen','region'].includes(input.captureMode)||!['top-left','top-right','bottom-left','bottom-right'].includes(input.toastPosition)||!Number.isInteger(input.toastFontSize)||input.toastFontSize<12||input.toastFontSize>24||!Number.isInteger(input.toastDuration)||input.toastDuration<0||input.toastDuration>120)throw new Error('截圖或通知設定無效。');
  if(input.provider==='custom')input.baseUrl=baseUrl(input);
  if(typeof input.allowInsecureHttp!=='boolean')throw new Error('HTTP 設定格式無效。');
  if (!validShortcut(input.shortcut)) throw new Error('快捷鍵需包含 Ctrl、Alt 或 Win，搭配字母、數字、方向鍵、Enter、Space 或 F1–F24。');
  if (!Object.hasOwn(PROVIDERS, input.provider)) throw new Error('請選擇支援的 AI 供應商。');
  if (!validModel(input.model)) throw new Error('模型名稱格式無效。');
  for (const field of ['practiceMode','autoCheckUpdates','fastAnswers', 'autoLaunch', 'consent', 'setupComplete']) if (typeof input[field] !== 'boolean') throw new Error('設定格式無效。');
  if (input.setupComplete && !input.consent) throw new Error('請先同意將截圖傳送至所選 AI 供應商。');
  return Object.fromEntries(Object.keys(DEFAULTS).map(k => [k, input[k]]));
}
class SettingsStore {
  constructor(file, crypto) {
    this.file = file; this.crypto = crypto; this.settings = { ...DEFAULTS }; this.keys = {}; this.warning = '';
    if (!fs.existsSync(file)) return;
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (data.version !== 1) throw new Error('version');
      this.settings = validateSettings(data.settings);
      if (!data.keys || typeof data.keys !== 'object' || Array.isArray(data.keys)) throw new Error('keys');
      for (const provider of Object.keys(PROVIDERS)) if (typeof data.keys[provider] === 'string') this.keys[provider] = data.keys[provider];
    } catch {
      this.settings = { ...DEFAULTS }; this.keys = {};
      this.warning = '無法讀取已保存的設定，請重新設定。原檔案會保留直到你儲存設定。';
    }
  }
  getKey(provider) {
    if (!Object.hasOwn(PROVIDERS, provider) || !this.keys[provider]) return '';
    try {
      if (!this.crypto.isEncryptionAvailable()) return '';
      return this.crypto.decryptString(Buffer.from(this.keys[provider], 'base64'));
    } catch { return ''; }
  }
  getPublic() {
    const keyStatus = Object.fromEntries(Object.keys(PROVIDERS).map(p => [p, Boolean(this.getKey(p))]));
    const unreadable=this.keys[this.settings.provider]&&!keyStatus[this.settings.provider];
    return { ...this.settings, hasKey: keyStatus[this.settings.provider], keyStatus, warning: this.warning || (unreadable?'已保存的 API 金鑰目前無法解密。請允許系統 Keychain 存取，或重新輸入此供應商的金鑰；原有加密資料仍保留。':'') };
  }
  save(input) {
    const settings = validateSettings(input);
    const keys = { ...this.keys };
    if(settings.provider==='custom' && settings.baseUrl!==this.settings.baseUrl)delete keys.custom;
    if (input.apiKey !== undefined && (typeof input.apiKey !== 'string' || input.apiKey.length > 4096 || /[\r\n]/.test(input.apiKey))) throw new Error('API key 格式無效。');
    const key = input.apiKey?.trim();
    if (key) {
      if (!this.crypto.isEncryptionAvailable()) throw new Error('系統加密服務無法使用，API key 尚未保存。請重新登入系統 後重試。');
      keys[settings.provider] = this.crypto.encryptString(key).toString('base64');
    }
    if (input.removeKey === true) delete keys[settings.provider];
    if (settings.setupComplete && !keys[settings.provider] && !PROVIDERS[settings.provider].optionalKey) throw new Error('請先填寫此供應商的 API key。');
    if(settings.setupComplete&&keys[settings.provider]){try{if(!this.crypto.isEncryptionAvailable()||!this.crypto.decryptString(Buffer.from(keys[settings.provider],'base64')).trim())throw new Error();}catch{throw new Error('已保存的 API 金鑰無法解密。請允許系統 Keychain 存取或重新輸入金鑰，原有資料尚未變更。');}}
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const temp = this.file + '.tmp';
    try {
      fs.writeFileSync(temp, JSON.stringify({ version: 1, settings, keys }, null, 2), { mode: 0o600 });
      fs.renameSync(temp, this.file);
    } catch {
      try { fs.unlinkSync(temp); } catch {}
      throw new Error('無法保存設定，請檢查磁碟空間或資料夾權限。');
    }
    this.settings = settings; this.keys = keys; this.warning = '';
    return this.getPublic();
  }
}
module.exports = { DEFAULTS, validShortcut, validateSettings, SettingsStore };
