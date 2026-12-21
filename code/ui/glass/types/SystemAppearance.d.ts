import type { ThestralUIElement } from '@thestralui/core';
import type { RefObject } from 'react';
import { type HapticFeedback } from './appearanceModel.js';
export { SystemSymbol } from '@thestralui/helpers-thestralui/ControlSymbol';
export declare function performHaptic(_feedback: HapticFeedback): void;
/** Attach this ref to the selected choice when changing it can reflow the form. */
export declare function useMaterialSelectionReveal(_value?: string, _related?: readonly RefObject<ThestralUIElement | null>[]): RefObject<ThestralUIElement | null> | undefined;
export declare function requestReaderFocus(node: {
    focus(): void;
}): void;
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