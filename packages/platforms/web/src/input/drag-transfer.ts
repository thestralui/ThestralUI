import type { DragEvent } from 'react'

const transferType = 'application/x-thestralui-card'

export function dragTransfer(
  value?: string,
  onDrop?: (value: string) => void,
  onDragChange?: (dragging: boolean) => void
) {
  return {
    draggable: value ? true : undefined,
    onDragStart: value
      ? (event: DragEvent<HTMLDivElement>) => {
          event.dataTransfer.setData(transferType, value)
          event.dataTransfer.effectAllowed = 'move'
          onDragChange?.(true)
        }
      : undefined,
    onDragEnd: value ? () => onDragChange?.(false) : undefined,
    onDragOver: onDrop
      ? (event: DragEvent<HTMLDivElement>) => {
          if (event.dataTransfer.types.includes(transferType)) {
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
          }
        }
      : undefined,
    onDrop: onDrop
      ? (event: DragEvent<HTMLDivElement>) => {
          const item = event.dataTransfer.getData(transferType)
          if (item) {
            event.preventDefault()
            event.stopPropagation()
            onDrop(item)
          }
        }
      : undefined,
  }
}
