import type { ComponentRef, DragEvent } from 'react'

export let dragTransfer: (
  value?: string,
  onDrop?: (value: string) => void,
  onDragChange?: (dragging: boolean) => void
) => {
  draggable: boolean | undefined
  onDragStart: ((event: DragEvent<ComponentRef<'div'>>) => void) | undefined
  onDragEnd: (() => void | undefined) | undefined
  onDragOver: ((event: DragEvent<ComponentRef<'div'>>) => void) | undefined
  onDrop: ((event: DragEvent<ComponentRef<'div'>>) => void) | undefined
}

export function bindDragTransfer(host: { dragTransfer: typeof dragTransfer }) {
  ;({ dragTransfer } = host)
}
