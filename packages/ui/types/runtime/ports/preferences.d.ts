import type { PreferenceUpdate } from '@thestralui/contracts/environment/preferences';
export declare let observePreferences: (receive: PreferenceUpdate) => () => void;
export declare function bindPreferences(host: {
    observePreferences: typeof observePreferences;
}): void;
//# sourceMappingURL=preferences.d.ts.map