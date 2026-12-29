import type { PreferenceUpdate } from '@thestralui/contracts/environment/preferences';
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
//# sourceMappingURL=preferences.d.ts.map