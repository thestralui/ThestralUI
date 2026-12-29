import { cardMoveHost, observeCommands } from '../../../runtime/ports/card-move'
import { useCallback, useEffect, useId, useState, type PropsWithChildren } from 'react'
import { Text } from '../../../styling/types/native-view'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { View } from '../../../styling/types/native-view'
import { type ThestralUIElement } from '../../../styling/types/types'
import { ButtonFrame } from '../../actions/button'
import {
  dispatchShortcut,
  type AppCommand,
} from '../../../behaviors/commands/CommandScope'
import type { CardInteractionProps } from './card-interaction.types'
import type { ReaderRevealGroupProps } from '../../../behaviors/accessibility/ReaderRevealGroup'
import type { SwipeActionProps } from '../../../behaviors/gestures/behaviourTypes'
import { useHistory } from '../../../behaviors/undo/undoHistory'
import { dragTransfer } from '../../../runtime/ports/drag-transfer'
import { createUseCardMove } from '../../../behaviors/gestures/useCardMove'

export function ReaderRevealGroup({ children }: ReaderRevealGroupProps) {
  return <>{children}</>
}

export function SwipeActionRow({ fallback, onOpen }: SwipeActionProps) {
  return <>{fallback(onOpen)}</>
}

const useCardMove = /* @__PURE__ */ createUseCardMove(cardMoveHost)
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
  const [control, setControl] = useState<React.ComponentRef<'span'> | null>(null)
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
    return observeCommands((key, event) => dispatchShortcut(commands, key, event))
  }, [commands])
  return <>{children}</>
}

export function useUndoHistory() {
  return useHistory()
}
export { usePullToRefresh } from '../../layout/scroll-view/use-pull-to-refresh'
