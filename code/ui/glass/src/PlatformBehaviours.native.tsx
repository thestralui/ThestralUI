import { optionalNativeView } from './optionalNativeView'
import type { PropsWithChildren } from 'react'
import { useCallback, useRef, useState } from 'react'
import { Platform, RefreshControl } from 'react-native'
import type { AppCommand, CardInteractionProps, SwipeActionProps } from './behaviourTypes'
import { useHistory, type NativeHistory } from './undoHistory'

const moduleName = 'ThestralBehaviours'
const bridge = (globalThis as any).expo?.modules?.[moduleName]
function host(name: string) {
  return optionalNativeView(bridge, moduleName, name)
}
const Card = host('CardInteractionView')
const Swipe = host('SwipeActionView')
const Commands = Platform.OS === 'ios' && host('CommandScopeView')
type ValueEvent = { nativeEvent: { value: string } }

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

export function SwipeActionRow({
  children,
  action,
  fallback,
  onOpen,
  label,
  testID,
}: SwipeActionProps) {
  const lastSwipe = useRef(0)
  const openAfterTap = useCallback(() => {
    if (Date.now() - lastSwipe.current > 400) onOpen?.()
  }, [onOpen])
  if (!Swipe) return <RowFallback fallback={fallback} onOpen={onOpen} />
  if (Platform.OS === 'android') {
    return (
      <Swipe
        onActivate={action.onPress}
        onRowSwipe={() => {
          lastSwipe.current = Date.now()
        }}
        onTouchStartCapture={() => {
          lastSwipe.current = 0
        }}
      >
        <RowFallback fallback={fallback} onOpen={onOpen && openAfterTap} />
      </Swipe>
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
