export type HapticFeedback = 'selection' | 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';
export type { SymbolEffect, SystemSymbolProps, } from '@thestralui/helpers-thestralui/ControlSymbol';
declare const defaultPreferences: {
    boldText: boolean;
    buttonShapes: boolean;
    reduceMotion: boolean;
    reduceTransparency: boolean;
    increaseContrast: boolean;
    differentiateWithoutColor: boolean;
    onOffLabels: boolean;
    preferCrossFade: boolean;
};
export type SystemPreferences = typeof defaultPreferences;
export type PreferenceUpdate = (values: Partial<SystemPreferences>) => void;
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