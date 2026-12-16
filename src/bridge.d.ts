export {};
declare global { interface Window { ce?: { call(method: string, input?: unknown): Promise<{ok: boolean; data?: any; error?: string}>; onAnswer(callback: (value: {text?: string; error?: string; busy?: boolean}) => void): () => void; }; } }
