import { useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { isValidElement, useId, useLayoutEffect, useRef, useState } from 'react'
import { Text } from '../../../styling/types/native-view'
import { View } from '../../../styling/types/native-view'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { useConfiguration } from '../../../styling/ComponentContext'
import type {
  AccessibilityActionEvent,
  GestureResponderEvent,
} from '../../../styling/ports/native-host'
import { copySelection } from '../../../runtime/ports/clipboard'
import { InteractionHold } from './interaction-hold'
import { DrawnMenu } from './drawn-menu'
import type { ContextMenuProps, EditMenuProps } from './interaction-types'
import { minimumControlSize } from '../presentation/presentation-metrics'
import { useControlTypography } from '../../../styling/typography/useControlTypography'

const holdDelay = 500
// A press on selectable text can bubble through several menus. Keep the
// innermost trigger without stopping unrelated touch listeners.
const claimedStarts = new WeakSet<object>()

// Untitled groups inherit their rows' localized names. Never start a
// deferred request just to describe the trigger.
function appendTitles(items: ContextMenuProps['items'], names: string[]) {
  for (const item of items) {
    if ('title' in item && item.title) names.push(item.title)
    else if ('items' in item) appendTitles(item.items, names)
    if (names.length === 4) break
  }
}

function AndroidSelection({ text }: { text: string }) {
  const body = useControlTypography('body')
  return (
    <Text
      {...body.text}
      userSelect="text"
      minHeight={minimumControlSize}
      verticalAlign="middle"
      color="color"
      paddingHorizontal="3"
      paddingVertical="2"
    >
      {text}
    </Text>
  )
}

function DrawnInteraction(props: Parameters<typeof DrawnInteractionContent>[0]) {
  if (
    !useDrawnControl(props.contextMenu ? 'ContextMenu' : 'EditMenu', 'DrawnInteraction')
  )
    return null
  return <DrawnInteractionContent {...props} />
}

function DrawnInteractionContent({
  children,
  contextMenu,
  accessibilityLabel,
  items,
  style,
  testID,
  preview,
  onCommit,
  commitLabel,
  selectedText,
  copyLabel,
}: ContextMenuProps &
  Omit<EditMenuProps, keyof ContextMenuProps> & { contextMenu?: boolean }) {
  const localID = useId()
  // Removing the last action or changing the selection retires the hold,
  // reader command and portal without taking focus away from the child.
  const messages = useMessages()
  const parentHold = useConfiguration().androidMenuHold
  const available = !isAndroid || !!(items.length || selectedText || preview || onCommit)
  const selection = isAndroid ? selectedText : undefined
  const [menu, setMenu] = useState({ selection, available, open: false })
  const { open } = menu
  const setOpen = (open: boolean) => setMenu({ selection, available, open })
  if (menu.selection !== selection || menu.available !== available) setOpen(false)
  const active = useRef<typeof menu | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const start = useRef<Pick<
    GestureResponderEvent['nativeEvent'],
    'pageX' | 'pageY' | 'identifier' | 'timestamp'
  > | null>(null)
  const held = useRef(false)
  const clear = () => {
    clearTimeout(timer.current)
    start.current = null
  }
  useLayoutEffect(() => {
    active.current = menu
    if (isAndroid && !menu.open) held.current = false
    return () => {
      active.current = null
      clear()
    }
  }, [menu])
  const present = () => {
    if (!available || (isAndroid && active.current !== menu)) return
    clear()
    held.current = true
    setOpen(true)
  }
  const begin = ({ nativeEvent }: GestureResponderEvent) => {
    if (!available || (isAndroid && active.current !== menu)) return
    clear()
    if (isAndroid) {
      if (open || nativeEvent.touches?.length > 1 || claimedStarts.has(nativeEvent))
        return
      claimedStarts.add(nativeEvent)
    }
    held.current = false
    const { pageX, pageY, identifier, timestamp } = nativeEvent
    start.current = { pageX, pageY, identifier, timestamp }
    timer.current = setTimeout(present, holdDelay)
  }
  const move = ({ nativeEvent }: GestureResponderEvent) => {
    const down = start.current
    if (!down) return
    if (
      (isAndroid &&
        (nativeEvent.touches?.length > 1 ||
          nativeEvent.identifier !== down.identifier)) ||
      Math.hypot(nativeEvent.pageX - down.pageX, nativeEvent.pageY - down.pageY) > 8
    )
      clear()
  }
  // A busy JS thread can receive both ends of a hold before its timer.
  // Resolve it from either the child's responder or the parent's touch
  // callback. Only the first one can consume a pending contact.
  const resolve = (event?: GestureResponderEvent, childHoldDelay?: number) => {
    if (!event?.nativeEvent || !start.current) return
    move(event)
    const down = start.current
    if (!down) return
    if (childHoldDelay !== undefined) {
      if (childHoldDelay >= holdDelay) present()
      else clear()
    } else if (
      event.nativeEvent.touches?.length === 0 &&
      event.nativeEvent.timestamp - down.timestamp >= holdDelay
    ) {
      present()
    }
  }
  const end = (event: GestureResponderEvent) => {
    const down = start.current
    if (
      !isAndroid ||
      !down ||
      !event?.nativeEvent ||
      event.nativeEvent.timestamp - down.timestamp < holdDelay
    )
      return clear()
    // The responder may still have an earlier child deadline to settle
    // during this dispatch. A plain trigger has no such callback.
    event.persist?.()
    clearTimeout(timer.current)
    queueMicrotask(() => {
      if (start.current !== down) return
      resolve(event)
      clear()
    })
  }
  const show = (event: { preventDefault(): void; stopPropagation(): void }) => {
    event.preventDefault()
    event.stopPropagation()
    clear()
    setOpen(true)
  }
  const web = isWeb
    ? {
        onContextMenu: show,
        onKeyDown: (e: { preventDefault(): void; stopPropagation(): void }) => {
          if (
            'key' in e &&
            (e.key === 'ContextMenu' ||
              ('shiftKey' in e && e.shiftKey && e.key === 'F10'))
          )
            show(e)
        },
        onClickCapture: (e: { preventDefault(): void; stopPropagation(): void }) => {
          if (held.current) {
            held.current = false
            e.preventDefault()
            e.stopPropagation()
          }
        },
      }
    : undefined
  const dismiss = () => {
    if (isAndroid) held.current = false
    setOpen(false)
  }
  const actions = [...items]
  if (
    onCommit &&
    !preview &&
    !items.some((item) => 'onPress' in item && item.onPress === onCommit)
  )
    actions.unshift({
      id: 'preview-commit',
      title: commitLabel ?? messages['menu.open'],
      onPress: onCommit,
    })
  if (selectedText) {
    actions.unshift({
      id: 'selection-copy',
      title: copyLabel ?? messages['menu.copy'],
      onPress: () => {
        void copySelection(selectedText)
      },
    })
  }
  let label = available && (accessibilityLabel || selectedText)
  if (isAndroid && available && !label) {
    const names: string[] = []
    if (
      isValidElement<{ accessibilityLabel?: string; 'aria-label'?: string }>(children)
    ) {
      const name = children.props.accessibilityLabel ?? children.props['aria-label']
      if (name) names.push(name)
    }
    appendTitles(actions, names)
    label = names.join(', ') || commitLabel || messages['menu.label']
  }
  return (
    <View
      {...web}
      {...(isAndroid && {
        // Yoga includes the minimum when distributing flex space. Keep
        // sibling triggers equal, even while their actions are refreshed.
        minWidth: minimumControlSize,
        minHeight: minimumControlSize,
        ...(!contextMenu && available && { justifyContent: 'center' }),
      })}
      {...(isAndroid &&
        label && {
          // Keep the child's primary action reachable as its own reader stop.
          importantForAccessibility: 'yes',
          accessibilityLabel: label,
          accessibilityActions: [{ name: 'longpress' }],
          onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
            if (nativeEvent.actionName === 'longpress' && !open) present()
          },
        })}
      style={style}
      testID={testID}
      {...(!testID && (isWeb ? { id: localID } : { nativeID: localID }))}
      onTouchStart={begin}
      onTouchMove={move}
      onTouchEnd={end}
      onTouchCancel={clear}
    >
      {isAndroid ? (
        <InteractionHold
          value={
            !available && parentHold
              ? parentHold
              : {
                  get current() {
                    return held.current
                  },
                  resolve,
                  cancel: clear,
                }
          }
        >
          {children}
        </InteractionHold>
      ) : (
        children
      )}
      {open && (
        <DrawnMenu
          anchorID={testID ?? localID}
          items={actions}
          header={
            selectedText ? (
              isAndroid ? (
                <AndroidSelection text={selectedText} />
              ) : (
                <Text userSelect="text">{selectedText}</Text>
              )
            ) : (
              preview
            )
          }
          onCommit={selectedText ? undefined : onCommit}
          commitLabel={commitLabel}
          onDismiss={dismiss}
        />
      )}
    </View>
  )
}
export const ContextMenu = (props: ContextMenuProps) => (
  <DrawnInteraction {...props} contextMenu />
)
export const EditMenu = (props: EditMenuProps) => <DrawnInteraction {...props} />
