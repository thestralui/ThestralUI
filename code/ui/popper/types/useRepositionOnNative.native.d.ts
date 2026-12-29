import { type ViewProps } from '@thestralui/core';
import { arrow, flip, hide, offset, shift, size, type UseFloatingProps, type UseFloatingReturn } from '@thestralui/floating';
export { arrow, flip, hide, offset, shift, size };
/**
 * Native has no autoupdate, so the floating position is recomputed by hand
 * whenever the two things that invalidate it change: the window (orientation,
 * scale) and the soft keyboard.
 */
export declare const useRepositionOnNative: (update: () => void, passThrough: boolean | undefined) => void;
export declare function useFloating(props: UseFloatingProps): UseFloatingReturn;
export declare function getAnchorPressProps(props: ViewProps, select: () => void): ViewProps;
//# sourceMappingURL=useRepositionOnNative.native.d.ts.map