import * as React from 'react';
import type { ThestralUIElement, WebElement } from './types.js';
/**
 * Creates a ref for web-only code that properly types to HTMLElement.
 * Useful when you need to access HTMLElement-specific properties (like selectionStart)
 * that aren't available on the cross-platform ThestralUIElement type.
 *
 * @example
 * ```tsx
 * const { ref, composedRef } = useWebRef<HTMLInputElement>(forwardedRef)
 * // ref.current is typed as HTMLInputElement
 * // composedRef is for passing to components
 * ```
 */
export declare function useWebRef<T extends ThestralUIElement | WebElement>(forwardedRef?: React.ForwardedRef<any>): {
    ref: React.RefObject<T | null>;
    composedRef: (node: T | null) => (() => void) | undefined;
};
//# sourceMappingURL=useWebRef.d.ts.map