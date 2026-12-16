const { test } = require('node:test');
const assert = require('node:assert/strict');
test('modifier-only presses are visible without committing a shortcut', async () => {
  const { readHotkey } = await import('../src/hotkey.mjs');
  assert.deepEqual(readHotkey({ key: 'Control', ctrlKey: true }), { preview: ['Ctrl'], shortcut: null });
  assert.deepEqual(readHotkey({ key: 'Shift', ctrlKey: true, shiftKey: true }), { preview: ['Ctrl', 'Shift'], shortcut: null });
  assert.equal(readHotkey({ key: 'Enter', ctrlKey: true }).shortcut, 'Control+Enter');
  assert.deepEqual(readHotkey({ key: 'a' }), { preview: ['A'], shortcut: null });
});
