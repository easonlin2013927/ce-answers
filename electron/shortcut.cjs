const { validShortcut } = require('./settings.cjs');
class ShortcutManager {
  constructor(api, callback) { this.api = api; this.callback = callback; this.current = ''; }
  check(key) {
    if (!validShortcut(key)) throw new Error('快捷鍵格式無效。');
    if (key === this.current) return true;
    const ok = this.api.register(key, () => {});
    if (ok) this.api.unregister(key);
    return ok;
  }
  change(key, persist) {
    if (!validShortcut(key)) throw new Error('快捷鍵格式無效。');
    if (key === this.current) return persist();
    if (!this.api.register(key, this.callback)) throw new Error('快捷鍵已被其他程式占用。');
    try { const result = persist(); if (this.current) this.api.unregister(this.current); this.current = key; return result; }
    catch (error) { this.api.unregister(key); throw error; }
  }
}
module.exports = { ShortcutManager };
