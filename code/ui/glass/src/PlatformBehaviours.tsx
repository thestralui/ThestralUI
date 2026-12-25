import { useEffect, type DragEvent } from 'react'
import { View } from '@thestralui/core'
import type { PropsWithChildren } from 'react'
import type {
  AppCommand,
  CardInteractionProps,
  ReaderRevealGroupProps,
  SwipeActionProps,
} from './behaviourTypes'
import { useHistory } from './undoHistory'

const transferType = 'application/x-thestralui-card'

/** Reveal a fitting rail and caption together on fresh Android reader focus. */
export function ReaderRevealGroup({ children }: ReaderRevealGroupProps) {
  return <>{children}</>
}

export function CardInteraction({
  children,
  value,
  testID,
  onDragChange,
  onDrop,
}: CardInteractionProps) {
  return (
    <View
      testID={testID}
      {...{ draggable: value ? true : undefined }}
      onDragStart={
        value
          ? (event: DragEvent<HTMLDivElement>) => {
              event.dataTransfer.setData(transferType, value)
              event.dataTransfer.effectAllowed = 'move'
              onDragChange?.(true)
            }
          : undefined
      }
      onDragEnd={value ? () => onDragChange?.(false) : undefined}
      onDragOver={
        onDrop
          ? (event: DragEvent<HTMLDivElement>) => {
              if (event.dataTransfer.types.includes(transferType)) {
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
              }
            }
          : undefined
      }
      onDrop={
        onDrop
          ? (event: DragEvent<HTMLDivElement>) => {
              const item = event.dataTransfer.getData(transferType)
              if (item) {
                event.preventDefault()
                event.stopPropagation()
                onDrop(item)
              }
            }
          : undefined
      }
    >
      {children}
    </View>
  )
}

export function SwipeActionRow({ fallback, onOpen }: SwipeActionProps) {
  return <>{fallback(onOpen)}</>
}

export function CommandScope({
  children,
  commands,
}: PropsWithChildren<{ commands: readonly AppCommand[] }>) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.altKey ||
        !(event.metaKey || event.ctrlKey) ||
        document.querySelector('[aria-modal="true"]')
      )
        return
      const key = event.key.toLowerCase()
      // Text editors own their local undo manager.
      if (
        key === 'z' &&
        event.target instanceof Element &&
        event.target.closest(
          'input,textarea,[contenteditable]:not([contenteditable="false"])'
        )
      )
        return
      const command = commands.find(
        (item) =>
          item.key === key && !!item.shift === event.shiftKey && item.enabled !== false
      )
      if (command) {
        event.preventDefault()
        command.onPress()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [commands])
  return <>{children}</>
}

export function useUndoHistory() {
  return useHistory()
}
// Browsers keep their standard page-reload and overscroll behavior.
export function usePullToRefresh(
  _reload?: () => Promise<void>,
  _onRefreshError?: (error: unknown) => void
) {
  return undefined
}
