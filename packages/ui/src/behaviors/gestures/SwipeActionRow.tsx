import {
  useCallback,
  useLayoutEffect,
  useRef,
  type ComponentType,
  type PropsWithChildren,
} from 'react'
import type { SwipeActionProps } from './behaviourTypes'

type TouchSample = { nativeEvent: { touches: readonly unknown[] } }
type SwipeHost = ComponentType<
  PropsWithChildren<{
    title: string
    systemImage?: string
    destructive: boolean
    rowLabel?: string
    rowID?: string
    accessible?: boolean
    selectable?: boolean
    onOpen?: () => void
    onActivate(): void
    onRowSwipe?(): void
    onTouchStartCapture?(event: TouchSample): void
    onTouchCancelCapture?(): void
    onTouchEndCapture?(event: TouchSample): void
  }>
>

function SwipeRowContent({
  render,
  onOpen,
}: {
  render: SwipeActionProps['fallback']
  onOpen?: () => void
}) {
  return render(onOpen)
}

function AndroidSwipeActionRow({
  NativeRow,
  action,
  fallback,
  onOpen,
  label,
}: Pick<SwipeActionProps, 'action' | 'fallback' | 'onOpen' | 'label'> & {
  NativeRow: SwipeHost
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
      systemImage={action.systemImage}
      destructive={!!action.destructive}
      rowLabel={label}
      onActivate={() => current.current?.action.onPress()}
      onRowSwipe={() => {
        if (touch.current) touch.current.cancelled = true
      }}
      onTouchStartCapture={({ nativeEvent }: TouchSample) => {
        touch.current = { cancelled: nativeEvent.touches.length > 1 }
      }}
      onTouchCancelCapture={() => {
        touch.current = null
      }}
      onTouchEndCapture={({ nativeEvent }: TouchSample) => {
        if (nativeEvent.touches.length) return
        const ended = touch.current
        // Pressability runs during this release dispatch.
        queueMicrotask(() => {
          if (touch.current === ended) touch.current = null
        })
      }}
    >
      <SwipeRowContent render={fallback} onOpen={onOpen && openAfterTap} />
    </NativeRow>
  )
}

export function createSwipeActionRow(Swipe: SwipeHost | null, isAndroid: boolean) {
  return function SwipeActionRow({
    children,
    action,
    fallback,
    onOpen,
    label,
    testID,
  }: SwipeActionProps) {
    if (!Swipe) return <>{fallback(onOpen)}</>
    if (isAndroid) {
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
}
