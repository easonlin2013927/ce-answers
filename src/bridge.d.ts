export {};
declare global { interface Window { ce?: { call(method: string, input?: unknown): Promise<{ok: boolean; data?: any; error?: string}>; onUpdate(callback: (value: {status:string;percent:number;version?:string;message?:string}) => void): () => void; onAnswer(callback: (value: {text?: string; error?: string; busy?: boolean}) => void): () => void; }; } }
