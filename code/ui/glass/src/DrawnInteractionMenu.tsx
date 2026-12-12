import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Text, View, isWeb } from '@thestralui/core'
import { PresentationButton } from './PresentationButton'
import type { GestureResponderEvent } from 'react-native'
import { copySelection } from './copySelection'
import { DrawnMenu } from './DrawnMenu'
import type { ContextMenuProps, EditMenuProps } from './interactionTypes'

function DrawnInteraction({
  children,
  items,
  style,
  testID,
  preview,
  onCommit,
  commitLabel,
  selectedText,
  copyLabel,
}: ContextMenuProps & Omit<EditMenuProps, keyof ContextMenuProps>) {
  const localID = useId()
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const start = useRef({ x: 0, y: 0 })
  const held = useRef(false)
  const clear = () => clearTimeout(timer.current)
  useEffect(() => clear, [])
  const begin = (event: GestureResponderEvent) => {
    clear()
    held.current = false
    start.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY }
    timer.current = setTimeout(() => {
      held.current = true
      setOpen(true)
    }, 500)
  }
  const move = (event: GestureResponderEvent) => {
    if (
      Math.hypot(
        event.nativeEvent.pageX - start.current.x,
        event.nativeEvent.pageY - start.current.y
      ) > 8
    )
      clear()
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
  let header: ReactNode = preview
  if (onCommit && preview) {
    header = (
      <PresentationButton
        accessibilityRole="button"
        accessibilityLabel={commitLabel}
        onPress={() => {
          setOpen(false)
          onCommit()
        }}
      >
        {preview}
      </PresentationButton>
    )
  }
  const actions = [...items]
  if (
    onCommit &&
    !preview &&
    !items.some((item) => 'onPress' in item && item.onPress === onCommit)
  )
    actions.unshift({
      id: 'preview-commit',
      title: commitLabel ?? 'Open',
      onPress: onCommit,
    })
  if (selectedText) {
    header = <Text userSelect="text">{selectedText}</Text>
    actions.unshift({
      id: 'selection-copy',
      title: copyLabel ?? 'Copy',
      onPress: () => {
        void copySelection(selectedText)
      },
    })
  }
  return (
    <View
      {...web}
      style={style}
      testID={testID}
      {...(!testID && (isWeb ? { id: localID } : { nativeID: localID }))}
      onTouchStart={begin}
      onTouchMove={move}
      onTouchEnd={clear}
      onTouchCancel={clear}
    >
      {children}
      {open && (
        <DrawnMenu
          anchorID={testID ?? localID}
          items={actions}
          header={header}
          onDismiss={() => setOpen(false)}
        />
      )}
    </View>
  )
}
export const ContextMenu = (props: ContextMenuProps) => <DrawnInteraction {...props} />
export const EditMenu = (props: EditMenuProps) => <DrawnInteraction {...props} />
