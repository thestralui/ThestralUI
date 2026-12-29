import type { PreferenceUpdate } from './contracts/preferences.js';
export declare function observePreferences(browser: {
    matchMedia: (query: string) => MediaQueryList;
} | undefined, receive: PreferenceUpdate): () => void;
//# sourceMappingURL=browserPreferences.d.ts.map