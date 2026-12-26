import type { PossibleRef } from './refTypes.js';
/**
 * A custom hook that composes multiple refs
 * Accepts callback refs and RefObject(s)
 */
export declare function useComposedRefs<T>(...refs: PossibleRef<T>[]): (node: T) => (() => void) | undefined;
//# sourceMappingURL=useRefCache.d.ts.map