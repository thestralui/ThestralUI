import { type RefObject } from 'react';
import { AccessibilityInfo, type ViewInstance } from 'react-native';
import { type HapticFeedback } from './appearanceModel.js';
export { SystemSymbol } from '@thestralui/helpers-thestralui/ControlSymbol';
export declare function performHaptic(kind: HapticFeedback): void;
/**
 * Attach this ref to the selected choice when changing it can reflow the form.
 * Related selections in the same pane are included in priority order when they fit.
 */
export declare function useMaterialSelectionReveal(value?: string, related?: readonly RefObject<ViewInstance | null>[]): RefObject<ViewInstance | null> | undefined;
export declare function requestReaderFocus(node: Parameters<typeof AccessibilityInfo.sendAccessibilityEvent>[0]): void;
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
//# sourceMappingURL=SystemAppearance.native.d.ts.map