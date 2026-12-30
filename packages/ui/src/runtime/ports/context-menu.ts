import type { ComponentRef, MouseEvent, PointerEvent } from 'react'

export let contextAnchor: (
  host: unknown,
  point: {
    x: number
    y: number
  } | null
) => ReturnType<ComponentRef<'span'>['getBoundingClientRect']>

export let contextPointer: (
  event: unknown
) => event is MouseEvent['nativeEvent'] | PointerEvent['nativeEvent']

export let restoreContextTrigger: (host: unknown) => void

export function bindContextMenu(host: {
  contextAnchor: typeof contextAnchor
  contextPointer: typeof contextPointer
  restoreContextTrigger: typeof restoreContextTrigger
}) {
  ;({ contextAnchor, contextPointer, restoreContextTrigger } = host)
}
