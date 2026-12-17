export function readHotkey(event: { key: string; ctrlKey?: boolean; altKey?: boolean; shiftKey?: boolean; metaKey?: boolean }, platform?: string): { preview: string[]; shortcut: string | null };
