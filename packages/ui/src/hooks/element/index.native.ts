export * from './useNativeRef'
export type {
  ThestralUIElementMethods,
  ThestralUIElement,
  ThestralUIWebElement,
  ThestralUINativeElement,
} from './types'

import { useNativeRef } from './useNativeRef'

// Web-only element methods are absent on the native host. Forward its ref
// without interpreting it as a document element.
export function useWebRef(forwardedRef?: React.ForwardedRef<any>) {
  return useNativeRef(forwardedRef)
}
