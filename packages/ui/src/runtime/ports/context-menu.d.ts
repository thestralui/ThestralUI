import type { ComponentRef, MouseEvent, PointerEvent } from 'react'

export function contextAnchor(
  host: unknown,
  point: {
    x: number
    y: number
  } | null
): ReturnType<ComponentRef<'span'>['getBoundingClientRect']>
export function contextPointer(
  event: unknown
): event is MouseEvent['nativeEvent'] | PointerEvent['nativeEvent']
export function restoreContextTrigger(host: unknown): void
