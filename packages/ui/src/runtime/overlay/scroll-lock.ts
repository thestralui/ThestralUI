import type { ComponentRef, RefObject } from 'react'
type Boundary = RefObject<ComponentRef<'template'> | null>

export let useDisableBodyScroll: (enabled: boolean) => { start: Boundary; end: Boundary }

export function bindRuntimeOverlayScrollLock(host: {
  useDisableBodyScroll: typeof useDisableBodyScroll
}) {
  ;({ useDisableBodyScroll } = host)
}
