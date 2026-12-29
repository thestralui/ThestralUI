import { useCallback, useEffect, useId, useState, type PropsWithChildren } from 'react'
import { Text, useMessages, View, type ThestralUIElement } from '@thestralui/core'
import { ButtonFrame } from '@thestralui/button'
import { dispatchShortcut, type AppCommand } from './CommandScope'
import type { CardInteractionProps } from './behaviourTypes'
import type { ReaderRevealGroupProps } from './ReaderRevealGroup'
import type { SwipeActionProps } from './gestureTypes'
import { useHistory } from './undoHistory'
import { dragTransfer } from './dragTransfer'
import { createUseCardMove } from './useCardMove'

export function ReaderRevealGroup({ children }: ReaderRevealGroupProps) {
  return <>{children}</>
}

export function SwipeActionRow({ fallback, onOpen }: SwipeActionProps) {
  return <>{fallback(onOpen)}</>
}

const moveChanged = 'thestralui:card-move'
const useCardMove = /* @__PURE__ */ createUseCardMove({
  ownerOf: (control: HTMLElement) => control.ownerDocument,
  observe(doc, sync) {
    doc.addEventListener(moveChanged, sync)
    return () => doc.removeEventListener(moveChanged, sync)
  },
  announce(doc) {
    doc.dispatchEvent(new Event(moveChanged))
  },
  listenForCancel(doc, cancel) {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      event.preventDefault()
      event.stopPropagation()
      cancel()
    }
    doc.addEventListener('keydown', onKey, true)
    return () => doc.removeEventListener('keydown', onKey, true)
  },
})

// These web-only actions accept provider overrides without requiring new keys
// from applications that supply their own message catalog.
const moveLabels = {
  'card.move': 'Move',
  'card.cancelMove': 'Cancel move',
  'card.dropHere': 'Drop here',
}

function CardMoveAction({
  label,
  value,
  onDragChange,
  onDrop,
}: Omit<CardInteractionProps, 'children'> & { label: string }) {
  const [control, setControl] = useState<HTMLElement | null>(null)
  const attach = useCallback((node: ThestralUIElement | null) => {
    setControl(node && 'accessKey' in node ? node : null)
  }, [])
  const [focused, setFocused] = useState(false)
  const { source, action, available, activate } = useCardMove(control, {
    value,
    onDrop,
    onDragChange,
  })
  const messages: ReturnType<typeof useMessages> & Partial<typeof moveLabels> =
    useMessages()

  // A separate control leaves any existing links or controls in the card
  // accessible. Reserve a row only while the action is visible so a long
  // translation cannot cover the card title or a neighbouring action.
  return (
    <ButtonFrame
      ref={attach}
      tabIndex={available ? 0 : -1}
      disabled={!available}
      aria-labelledby={label + '-action ' + label}
      aria-pressed={value ? source : undefined}
      aria-keyshortcuts={source ? 'Escape' : undefined}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onClick={activate}
      style={
        focused || source
          ? { alignSelf: 'flex-end', minHeight: 24, maxWidth: '100%' }
          : {
              position: 'absolute',
              insetInlineEnd: 0,
              top: 0,
              clipPath: 'inset(50%)',
              overflow: 'hidden',
              width: 1,
              height: 1,
              padding: 0,
              border: 0,
            }
      }
    >
      <Text id={label + '-action'}>{messages[action] ?? moveLabels[action]}</Text>
    </ButtonFrame>
  )
}

export function CardInteraction({
  children,
  value,
  testID,
  onDragChange,
  onDrop,
}: CardInteractionProps) {
  const label = useId()
  return (
    <View
      id={label}
      position="relative"
      testID={testID}
      {...dragTransfer(value, onDrop, onDragChange)}
    >
      {(value || onDrop) && (
        <CardMoveAction
          label={label}
          value={value}
          onDrop={onDrop}
          onDragChange={onDragChange}
        />
      )}
      {children}
    </View>
  )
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
      dispatchShortcut(commands, key, event)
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
