import type { ComponentRef, RefObject } from 'react'
type Boundary = RefObject<ComponentRef<'template'> | null>
export function useDisableBodyScroll(enabled: boolean): { start: Boundary; end: Boundary }
