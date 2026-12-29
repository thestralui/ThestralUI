import { useComposedRefs } from '../../runtime/refs'
import * as React from 'react'
import type { ThestralUIElement, WebElement } from '../../runtime/element-refs'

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
export function useWebRef<T extends ThestralUIElement | WebElement>(
  forwardedRef?: React.ForwardedRef<any>
) {
  const ref = React.useRef<T>(null)
  const composedRef = useComposedRefs(ref, forwardedRef as any)
  return { ref, composedRef }
}
