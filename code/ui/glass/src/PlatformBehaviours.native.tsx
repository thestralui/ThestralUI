import { optionalNativeView } from './optionalNativeView'
import type { PropsWithChildren } from 'react'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import {
  PixelRatio,
  Platform,
  RefreshControl,
  type GestureResponderEvent,
} from 'react-native'
import { ReaderGroupInset } from './readerGroupInset'
import { nestedControlInset } from './presentationMetrics'
import type {
  AppCommand,
  CardInteractionProps,
  ReaderRevealGroupProps,
  SwipeActionProps,
} from './behaviourTypes'
import { useHistory, type NativeHistory } from './undoHistory'

const moduleName = 'ThestralBehaviours'
const bridge = (globalThis as any).expo?.modules?.[moduleName]
function host(name: string) {
  return optionalNativeView(bridge, moduleName, name)
}
const Card = host('CardInteractionView')
const Swipe = host('SwipeActionView')
const Commands = Platform.OS === 'ios' && host('CommandScopeView')
const ReaderGroup = optionalNativeView(
  Platform.OS === 'android' &&
    (globalThis as any).expo?.modules?.ThestralMaterial?.readerGroupAvailable,
  'ThestralMaterial',
  'MaterialReaderGroup'
)
type ValueEvent = { nativeEvent: { value: string } }

/** Reveal a fitting rail and caption together on fresh Android reader focus. */
export function ReaderRevealGroup({
  children,
  revealFromStart,
  keepRowsVisible,
}: ReaderRevealGroupProps) {
  if (!ReaderGroup) return <>{children}</>
  return (
    <ReaderGroup
      accessible={false}
      collapsable={false}
      revealFromStart={revealFromStart}
      keepRowsVisible={keepRowsVisible}
    >
      <ReaderGroupInset.Provider value={nestedControlInset(PixelRatio.get())}>
        {children}
      </ReaderGroupInset.Provider>
    </ReaderGroup>
  )
}

export function CardInteraction({
  children,
  value,
  onDrop,
  onDragChange,
  testID,
}: CardInteractionProps) {
  if (!Card) return <>{children}</>
  return (
    <Card
      testID={testID}
      value={value}
      acceptsDrop={!!onDrop}
      accessible={false}
      onTransfer={(event: ValueEvent) => onDrop?.(event.nativeEvent.value)}
      onDragState={(event: { nativeEvent: { dragging: boolean } }) =>
        onDragChange?.(event.nativeEvent.dragging)
      }
    >
      {children}
    </Card>
  )
}

function RowFallback({
  fallback,
  onOpen,
}: Pick<SwipeActionProps, 'fallback' | 'onOpen'>) {
  return <>{fallback(onOpen)}</>
}

function AndroidSwipeActionRow({
  NativeRow,
  action,
  fallback,
  onOpen,
  label,
}: Pick<SwipeActionProps, 'action' | 'fallback' | 'onOpen' | 'label'> & {
  NativeRow: NonNullable<typeof Swipe>
}) {
  // A press can remain inside a wide row throughout a long swipe. Keep
  // fallback suppression tied to this touch only. Reader and keyboard
  // activations have no touch, and a fresh tap always gets its own state.
  const touch = useRef<{ cancelled: boolean } | null>(null)
  const current = useRef<Pick<SwipeActionProps, 'action' | 'onOpen'> | null>(null)
  useLayoutEffect(() => {
    current.current = { action, onOpen }
    return () => {
      current.current = null
    }
  }, [action, onOpen])
  const openAfterTap = useCallback(() => {
    if (!touch.current?.cancelled) current.current?.onOpen?.()
  }, [])
  return (
    <NativeRow
      title={action.title}
      rowLabel={label}
      onActivate={() => current.current?.action.onPress()}
      onRowSwipe={() => {
        if (touch.current) touch.current.cancelled = true
      }}
      onTouchStartCapture={({ nativeEvent }: GestureResponderEvent) => {
        touch.current = { cancelled: nativeEvent.touches.length > 1 }
      }}
      onTouchCancelCapture={() => {
        touch.current = null
      }}
      onTouchEndCapture={({ nativeEvent }: GestureResponderEvent) => {
        if (nativeEvent.touches.length) return
        const ended = touch.current
        // Pressability runs during this release dispatch.
        queueMicrotask(() => {
          if (touch.current === ended) touch.current = null
        })
      }}
    >
      <RowFallback fallback={fallback} onOpen={onOpen && openAfterTap} />
    </NativeRow>
  )
}

export function SwipeActionRow({
  children,
  action,
  fallback,
  onOpen,
  label,
  testID,
}: SwipeActionProps) {
  if (!Swipe) return <RowFallback fallback={fallback} onOpen={onOpen} />
  if (Platform.OS === 'android') {
    // Material can finish settling after a cell has been rebound. Give a
    // replacement its own native tag and retire queued callbacks from the
    // old row, even if the same item subsequently returns.
    return (
      <AndroidSwipeActionRow
        key={JSON.stringify([testID, label, action.title])}
        NativeRow={Swipe}
        action={action}
        fallback={fallback}
        onOpen={onOpen}
        label={label}
      />
    )
  }
  return (
    <Swipe
      title={action.title}
      rowLabel={label}
      rowID={testID}
      selectable={!!onOpen}
      onOpen={onOpen}
      systemImage={action.systemImage}
      destructive={!!action.destructive}
      onActivate={action.onPress}
      accessible={false}
    >
      {children}
    </Swipe>
  )
}

export function CommandScope({
  children,
  commands,
}: PropsWithChildren<{ commands: readonly AppCommand[] }>) {
  if (!Commands) return <>{children}</>
  // Editing commands already live in UIKit's Edit menu and target the current editor.
  const navigation = commands.filter((item) => item.key !== 'z')
  return (
    <Commands
      style={{ flex: 1 }}
      accessible={false}
      commands={navigation.map(({ id, key, title, shift, enabled, focusSearch }) => ({
        id,
        key,
        title,
        shift: !!shift,
        ...(focusSearch === undefined ? {} : { focusSearch }),
        enabled: enabled !== false,
      }))}
      onInvoke={(event: ValueEvent) =>
        navigation
          .find((item) => item.id === event.nativeEvent.value && item.enabled !== false)
          ?.onPress()
      }
    >
      {children}
    </Commands>
  )
}

let historyID = 0
function nativeHistory(): NativeHistory | undefined {
  if (Platform.OS !== 'ios' || !bridge?.registerUndo) return
  const owner = ++historyID
  return {
    register: (id, title) => bridge.registerUndo(owner, id, title),
    perform: (direction) => bridge.performUndo(owner, direction === 'redo'),
    clear: () => bridge.clearUndo(owner),
    subscribe(fn) {
      const sub = bridge.addListener(
        'onUndoReplay',
        (event: { owner: number; id: number; redo: boolean }) => {
          if (owner === event.owner) fn(event.id, event.redo ? 'redo' : 'undo')
        }
      )
      return () => sub.remove()
    },
  }
}
export function useUndoHistory() {
  return useHistory(nativeHistory)
}

export function usePullToRefresh(reload?: () => Promise<void>) {
  const running = useRef(false)
  const [refreshing, update] = useState(false)
  if (!reload) return undefined
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={async () => {
        if (running.current) return
        running.current = true
        update(true)
        try {
          await reload()
        } finally {
          running.current = false
          update(false)
        }
      }}
    />
  )
}
