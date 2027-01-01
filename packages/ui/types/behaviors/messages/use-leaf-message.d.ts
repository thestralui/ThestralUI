import { type MessageCatalog } from './MessageProvider.js';
/** Pass localized substitutions. An explicit empty translation is intentional. */
export declare function useLeafMessage(key: keyof MessageCatalog, fallback: string, values?: Record<string, string | number>, override?: string): string;
//# sourceMappingURL=use-leaf-message.d.ts.map