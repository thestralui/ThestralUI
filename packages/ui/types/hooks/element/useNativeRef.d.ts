import * as React from 'react';
import type { TextInputInstance as TextInput } from '../../runtime/input-ref.js';
/**
 * Creates a ref for native-only code that properly types to View.
 * Returns both ref and composedRef for component usage.
 *
 * @example
 * ```tsx
 * const { ref, composedRef } = useNativeRef(forwardedRef)
 * // ref.current is typed as View
 * ```
 */
export declare function useNativeRef(forwardedRef?: React.ForwardedRef<any>): {
    ref: React.RefObject<import("../../styling/types/native/index.js").ViewInstance | null>;
    composedRef: (node: import("../../styling/types/native/index.js").ViewInstance | null) => (() => void) | undefined;
};
/**
 * Creates a ref for native TextInput components.
 * Returns both ref and composedRef for component usage.
 *
 * @example
 * ```tsx
 * const { ref, composedRef } = useNativeInputRef(forwardedRef)
 * // ref.current is typed as TextInput
 * ```
 */
export declare function useNativeInputRef(forwardedRef?: React.ForwardedRef<any>): {
    ref: React.RefObject<TextInput | null>;
    composedRef: (node: TextInput | null) => (() => void) | undefined;
};
//# sourceMappingURL=useNativeRef.d.ts.map