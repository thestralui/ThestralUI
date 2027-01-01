export { SystemSymbol } from '../../media/icon/control-symbol.js';
import { type ViewInstance } from '../../../styling/ports/native-host.js';
import { type HapticFeedback } from './appearance.js';
import type { RefObject } from 'react';
export { requestReaderFocus } from '../../../behaviors/accessibility/readerFocus.native.js';
export declare function performHaptic(kind: HapticFeedback): void;
/** Attach to the selected choice when changing it can reflow the form. */
export declare const useMaterialSelectionReveal: (value?: string, related?: readonly RefObject<ViewInstance | null>[]) => RefObject<ViewInstance | null> | undefined;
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
//# sourceMappingURL=system-appearance.native.d.ts.map