import type { PreferenceUpdate } from './contracts/preferences.js';
export type { SystemPreferences, PreferenceUpdate } from './contracts/preferences.js';
export type HapticFeedback = 'selection' | 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';
export type { SymbolEffect, SystemSymbolProps, } from '@thestralui/helpers-thestralui/ControlSymbol';
export declare function makePreferenceStore(observe: (receive: PreferenceUpdate) => () => void): () => {
    boldText: boolean;
    buttonShapes: boolean;
    reduceMotion: boolean;
    reduceTransparency: boolean;
    increaseContrast: boolean;
    differentiateWithoutColor: boolean;
    onOffLabels: boolean;
    preferCrossFade: boolean;
};
//# sourceMappingURL=appearanceModel.d.ts.map