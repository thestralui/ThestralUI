import type { ThemeScope, ThemeState } from '../types.js';
type ID = string;
declare function createRegistry(): {
    allListeners: Map<string, {
        parentId: ID;
        notify: (forced?: boolean) => void;
    }>;
    listenersByParent: Record<ID, Set<ID>>;
    providerScopes: Map<string, ThemeScope>;
    snapshots: WeakMap<ThemeState, ThemeScope>;
    nextSubscriber: number;
    palette: object | undefined;
    themeNameCache: Map<string, string | null>;
    revision: number;
    force(): void;
    sizes(): {
        layers: number;
        parents: number;
        listeners: number;
        listenerParents: number;
    };
};
export declare function themeRegistry(): ReturnType<typeof createRegistry>;
export declare function subscribeTheme(parentId: string, id: string, notify: (forced?: boolean) => void): () => void;
export declare const forceUpdateThemes: () => void | undefined;
export declare function getThemeProviderChainSizes(): {
    layers: number;
    parents: number;
    listeners: number;
    listenerParents: number;
};
export declare function scheduleUpdate(id: string): void;
export declare function notifyThemeTree(descendants: Set<ID>, forced?: boolean): void;
export {};
//# sourceMappingURL=themeRegistry.d.ts.map