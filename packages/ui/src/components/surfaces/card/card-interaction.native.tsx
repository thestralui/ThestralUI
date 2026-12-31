import { useNativeHost } from '../../../runtime/ports/control-labels'
import { nativeControlView } from '../../../styling/ports/native-controls'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { isAndroid } from '../../../runtime/environment'
import { PixelRatio, RefreshControl } from '../../../styling/ports/native-host'
import { createReaderRevealGroup } from '../../../behaviors/accessibility/ReaderRevealGroup'
import { createCommandScope } from '../../../behaviors/commands/CommandScope'
import { createSwipeActionRow } from '../../../behaviors/gestures/SwipeActionRow'
import { nestedControlInset } from '../../overlays/presentation/presentation-metrics'
import type { CardInteractionProps } from './card-interaction.types'
import { useHistory } from '../../../behaviors/undo/undoHistory'
import { nativeHistory } from '../../../runtime/ports/undo-history'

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
  const { bridge } = useNativeHost()
  return useHistory(() =>
    isAndroid
      ? undefined
      : nativeHistory(getNativeCapabilities().modules.ThestralBehaviours, bridge)
  )
}

import { createPullToRefresh } from '../../layout/scroll-view/use-pull-to-refresh.native'

export const usePullToRefresh = createPullToRefresh(() => RefreshControl)
