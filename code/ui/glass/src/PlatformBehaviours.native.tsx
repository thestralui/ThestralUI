import { NativeRefreshControl } from './refreshHost'
import { nativeControlView } from '@thestralui/native'
import { getNativeCapabilities, isAndroid } from '@thestralui/constants'
import { useCallback, useRef, useState } from 'react'
import { PixelRatio, RefreshControl } from 'react-native'
import { createReaderRevealGroup } from './ReaderRevealGroup'
import { createCommandScope } from './CommandScope'
import { createSwipeActionRow } from './SwipeActionRow'
import { nestedControlInset } from './presentationMetrics'
import type { CardInteractionProps } from './behaviourTypes'
import { useHistory } from './undoHistory'
import { nativeHistory } from './nativeHistory'

const Card = nativeControlView('CardInteraction')
export const SwipeActionRow = createSwipeActionRow(
  nativeControlView('SwipeActionRow'),
  isAndroid
)
export const CommandScope = createCommandScope(
  nativeControlView('CommandScope'),
  isAndroid
)
export const ReaderRevealGroup = createReaderRevealGroup(
  isAndroid ? nativeControlView('ReaderRevealGroup') : null,
  () => nestedControlInset(PixelRatio.get())
)
type ValueEvent = { nativeEvent: { value: string } }

export function CardInteraction({
  children,
  value,
  onDrop,
  onDragChange,
  testID,
}: CardInteractionProps) {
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

export function useUndoHistory() {
  return useHistory(() =>
    isAndroid
      ? undefined
      : nativeHistory(getNativeCapabilities().modules.ThestralBehaviours)
  )
}

export function usePullToRefresh(
  reload?: () => Promise<void>,
  onRefreshError?: (error: unknown) => void
) {
  const running = useRef(false)
  const [refreshing, update] = useState(false)
  const onRefresh = useCallback(async () => {
    if (!reload || running.current) return
    running.current = true
    update(true)
    try {
      await reload()
    } catch (error) {
      onRefreshError?.(error)
    } finally {
      running.current = false
      update(false)
    }
  }, [reload, onRefreshError])
  return reload ? (
    <NativeRefreshControl
      host={RefreshControl}
      refreshing={refreshing}
      onRefresh={onRefresh}
    />
  ) : undefined
}
