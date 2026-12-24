import { type UseFloatingProps } from '@thestralui/floating';
/**
 * Native has no autoupdate, so the floating position is recomputed by hand
 * whenever the two things that invalidate it change: the window (orientation,
 * scale) and the soft keyboard.
 */
export declare const useRepositionOnNative: (update: () => void, passThrough: boolean | undefined) => void;
export declare function useFloating(props: UseFloatingProps): import("@thestralui/floating").UseFloatingReturn;
//# sourceMappingURL=useRepositionOnNative.native.d.ts.map