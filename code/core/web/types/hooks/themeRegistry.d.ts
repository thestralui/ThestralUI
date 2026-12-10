import type { ThemeScope } from '../types.js';
type ID = string;
export declare const listenersByParent: Record<ID, Set<ID>>;
export declare const providerScopes: Map<string, ThemeScope>;
export declare let themeRevision: number;
export declare function subscribeTheme(parentId: string, id: string, notify: (forced?: boolean) => void): () => void;
export declare const forceUpdateThemes: () => void;
export declare const getThemeProviderChainSizes: () => {
    layers: number;
    parents: number;
    listeners: number;
    listenerParents: number;
};
export declare const themeNameCache: Map<string, string | null>;
export declare function scheduleUpdate(id: string): void;
export declare function notifyThemeTree(descendants: Set<ID>, forced?: boolean): void;
export {};
//# sourceMappingURL=themeRegistry.d.ts.map