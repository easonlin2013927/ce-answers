export function readHotkey(event, platform='win32') {
  const modifiers = [event.ctrlKey && 'Control', event.altKey && 'Alt', event.shiftKey && 'Shift', event.metaKey && (platform==='darwin'?'Command':'Super')].filter(Boolean);
  const modifierOnly = ['Control', 'Alt', 'Shift', 'Meta'].includes(event.key);
  const key = event.key === ' ' ? 'Space' : event.key.startsWith('Arrow') ? event.key.slice(5) : event.key.length === 1 ? event.key.toUpperCase() : event.key;
  const parts = modifierOnly ? modifiers : [...modifiers, key];
  const valid = !modifierOnly && modifiers.some(m => m !== 'Shift') && /^(?:[A-Z0-9]|Enter|Space|F(?:[1-9]|1[0-9]|2[0-4])|Up|Down|Left|Right)$/.test(key);
  return { preview: parts.map(p => p === 'Control' ? 'Ctrl' : p === 'Super' ? 'Win' : p === 'Command' ? 'Cmd' : p), shortcut: valid ? parts.join('+') : null };
}
