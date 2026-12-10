import { type HapticFeedback } from './appearanceModel.js';
export { SystemSymbol } from '@thestralui/helpers-thestralui/ControlSymbol';
export declare function performHaptic(_feedback: HapticFeedback): void;
export declare const useSystemPreferences: () => {
    boldText: boolean;
    buttonShapes: boolean;
    reduceMotion: boolean;
    reduceTransparency: boolean;
    increaseContrast: boolean;
    differentiateWithoutColor: boolean;
    onOffLabels: boolean;
    preferCrossFade: boolean;
};
//# sourceMappingURL=SystemAppearance.d.ts.map