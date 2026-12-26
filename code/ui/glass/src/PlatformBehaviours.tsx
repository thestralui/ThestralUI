import { useCallback, useEffect, useId, useState, type DragEvent } from 'react'
import { Text, useMessages, View, type ThestralUIElement } from '@thestralui/core'
import { ButtonFrame } from '@thestralui/button'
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

type CardMove = {
  source: HTMLElement
  value: string
  finish(): void
}

const moves = new WeakMap<Document, CardMove>()
const moveChanged = 'thestralui:card-move'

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
  const [move, setMove] = useState<CardMove>()
  const messages: ReturnType<typeof useMessages> & Partial<typeof moveLabels> =
    useMessages()
  const source = move?.source === control
  const action = source
    ? 'card.cancelMove'
    : move && onDrop
      ? 'card.dropHere'
      : 'card.move'
  const available = !!(value || (move && onDrop))

  useEffect(() => {
    if (!control) return
    const doc = control.ownerDocument
    const sync = () => setMove(moves.get(doc))
    sync()
    doc.addEventListener(moveChanged, sync)
    return () => {
      doc.removeEventListener(moveChanged, sync)
      const current = moves.get(doc)
      if (current?.source === control) current.finish()
    }
  }, [control, value])

  function activate() {
    if (!control) return
    const doc = control.ownerDocument
    const current = moves.get(doc)
    if (current) {
      try {
        if (current.source !== control && onDrop) onDrop(current.value)
      } finally {
        current.finish()
      }
      if (current.source === control || onDrop) return
    }
    if (!value) return

    const announce = () => doc.dispatchEvent(new Event(moveChanged))
    const cancel = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      event.preventDefault()
      event.stopPropagation()
      finish()
      control?.focus()
    }
    function finish() {
      if (moves.get(doc)?.source !== control) return
      moves.delete(doc)
      doc.removeEventListener('keydown', cancel, true)
      announce()
      onDragChange?.(false)
    }

    moves.set(doc, { source: control, value, finish })
    doc.addEventListener('keydown', cancel, true)
    onDragChange?.(true)
    announce()
  }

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
