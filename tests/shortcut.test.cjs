const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ShortcutManager } = require('../electron/shortcut.cjs');
function fixture() {
  const keys = new Set();
  const api = { register: key => { if (key === 'Alt+X') return false; keys.add(key); return true; }, unregister: key => keys.delete(key) };
  return { keys, manager: new ShortcutManager(api, () => {}) };
}
test('shortcut registration detects collision without losing previous key', () => {
  const { keys, manager } = fixture();
  manager.change('Control+Enter', () => {});
  assert.throws(() => manager.change('Alt+X', () => {}), /占用/);
  assert.deepEqual([...keys], ['Control+Enter']);
});
test('failed persistence rolls back new shortcut and keeps old key', () => {
  const { keys, manager } = fixture();
  manager.change('Control+Enter', () => {});
  assert.throws(() => manager.change('Alt+A', () => { throw new Error('disk full'); }), /disk full/);
  assert.deepEqual([...keys], ['Control+Enter']);
});
test('availability probes release temporary key and reject unsafe key', () => {
  const { keys, manager } = fixture();
  assert.equal(manager.check('Control+K'), true);
  assert.equal(keys.size, 0);
  assert.equal(manager.check('Alt+X'), false);
  assert.throws(() => manager.check('Enter'));
});
