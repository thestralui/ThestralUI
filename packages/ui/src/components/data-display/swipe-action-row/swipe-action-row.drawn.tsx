'use client'

import { useEffect, useRef, useState } from 'react'
import { SameStyle, useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { useDragSession } from '../../../behaviors/gestures/drag-session'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { subscribeBack } from '../../../runtime/overlay/dismissal'
import { layerHost, observePointerOutside } from '../../../runtime/overlay/layers'
import { cardMoveHost } from '../../../runtime/ports/card-move'
import { observeAnchorScroll } from '../../../runtime/ports/menu-events'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { View } from '../../../styling/types/native-view'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { PresentationButton } from '../../actions/button/presentation-button'
import { RowOutside } from './outside'
import { ActionFace, RowBody, RowButton, rowSurface } from './row-content'
import { revealOffset, settleRow } from './swipe-action-row.model'
import type { SwipeActionRowProps } from './swipe-action-row.types'

let closePrevious: (() => void) | undefined

export function SameStyleRow(props: Omit<SwipeActionRowProps, 'native'>) {
  return (
    <SameStyle>
      <DrawnRow
        key={JSON.stringify([
          props.testID,
          props.label,
          props.action.title,
          props.action.tone,
          props.action.destructive,
          props.direction,
          props.disabled,
          props.readOnly,
        ])}
        {...props}
      />
    </SameStyle>
  )
}

function DrawnRow(props: SwipeActionRowProps) {
  const { label, action, onOpen, readOnly, disabled, testID } = props
  const enabled = !disabled && !readOnly
  const valid = useDrawnControl('SwipeActionRow', 'SwipeActionRow')
  const direction = useDirection(props.direction)
  const sign = direction === 'rtl' ? 1 : -1
  const [width, setWidth] = useState(320)
  const [actionWidth, setActionWidth] = useState(96)
  const [open, setOpen] = useState(false)
  const [offset, setOffset] = useState<number>()
  const wrap = useAccessibleLayout() || actionWidth > width * 0.55
  const distance = Math.min(actionWidth, width * 0.55)
  const shift = offset ?? (open && !wrap ? distance : 0)
  const revealed = open && offset === undefined
  const inside = useRef(false)
  const swiped = useRef(false)
  const origin = useRef({ x: 0, y: 0 })
  const root = useRef<View>(null)
  const trigger = useRef<View>(null)
  const buttonRef = useRef<View>(null)
  const keyboard = useRef(false)
  useEffect(() => {
    if (revealed && keyboard.current) buttonRef.current?.focus()
    keyboard.current = false
  }, [revealed])
  const dismiss = useEvent(() => {
    setOpen(false)
    setOffset(undefined)
  })
  const restore = useEvent(() => {
    dismiss()
    trigger.current?.focus()
  })
  const title = useLeafMessage(
    open ? 'swipe.hide' : 'swipe.show',
    open ? 'Hide actions for {label}' : 'Show actions for {label}',
    { label }
  )
  const execute = useEvent(() => {
    if (!enabled) return
    restore()
    action.onPress()
  })
  useEffect(() => {
    if (!open) return
    closePrevious?.()
    closePrevious = dismiss
    const node = isWeb && layerHost(root.current)
    const doc = node && cardMoveHost.ownerOf(node)
    const escape = doc
      ? cardMoveHost.listenForCancel(doc, restore)
      : subscribeBack?.(() => {
          dismiss()
          return true
        })
    const outside = doc && observePointerOutside(doc, inside, () => true, dismiss)
    const scroll =
      node &&
      observeAnchorScroll(
        () => null,
        () => node,
        dismiss
      )
    return () => {
      if (closePrevious === dismiss) closePrevious = undefined
      escape?.()
      if (outside) outside()
      if (scroll) scroll()
    }
  }, [open, dismiss, restore])
  const drag = useDragSession({
    axis: 'x',
    disabled: !enabled,
    owner: direction,
    onStart() {
      swiped.current = true
    },
    onMove({ dx }) {
      setOffset(revealOffset(dx * sign, distance, open))
    },
    onEnd({ dx, vx }) {
      setOpen(settleRow(revealOffset(dx * sign, distance, open), distance, vx * sign))
      setOffset(undefined)
    },
    onCancel() {
      swiped.current = false
      setOffset(undefined)
    },
  })
  if (!valid) return null
  const button = (
    <RowButton target={buttonRef} action={action} testID={testID} onPress={execute} />
  )
  return (
    <View
      ref={root}
      {...rowSurface}
      direction={direction}
      gap={4}
      style={props.style}
      testID={testID}
      opacity={disabled ? 0.55 : 1}
      onKeyDown={(event) => {
        swiped.current = false
        keyboard.current = event.key === 'Enter' || event.key === ' '
      }}
      onPointerDownCapture={() => {
        keyboard.current = false
        inside.current = true
        swiped.current = false
      }}
      onTouchStartCapture={({ nativeEvent }) => {
        origin.current = { x: nativeEvent.pageX, y: nativeEvent.pageY }
        swiped.current = false
        if (closePrevious !== dismiss) closePrevious?.()
      }}
      onTouchMoveCapture={({ nativeEvent }) => {
        if (!open || isWeb) return
        const dy = Math.abs(nativeEvent.pageY - origin.current.y)
        const dx = Math.abs(nativeEvent.pageX - origin.current.x)
        if (dy >= 8 && dy >= dx * 1.5) dismiss()
      }}
      onTouchCancelCapture={() => {
        swiped.current = false
      }}
      onTouchEndCapture={() =>
        queueMicrotask(() => {
          swiped.current = false
        })
      }
    >
      <View flexDirection="row" alignItems="center" gap={4}>
        <View
          flex={1}
          minWidth={0}
          position="relative"
          overflow="hidden"
          onLayout={({ nativeEvent }) => {
            if (nativeEvent.layout.width) setWidth(nativeEvent.layout.width)
          }}
        >
          {enabled && (
            <View
              position="absolute"
              insetInlineEnd={0}
              maxWidth="100%"
              minWidth={48}
              alignItems="center"
              justifyContent="center"
              top={0}
              bottom={0}
            >
              {revealed && !wrap ? (
                button
              ) : (
                <View
                  aria-hidden
                  pointerEvents="none"
                  minWidth={48}
                  maxWidth="100%"
                  opacity={shift > 0 ? 1 : 0}
                  onLayout={({ nativeEvent }) => {
                    if (nativeEvent.layout.width) setActionWidth(nativeEvent.layout.width)
                  }}
                >
                  <ActionFace action={action} />
                </View>
              )}
            </View>
          )}
          {drag.wrap(
            <View
              {...drag.handlers}
              testID={testID && testID + '-body'}
              flexDirection="row"
              backgroundColor="background-hover"
              minHeight={48}
              alignItems="center"
              paddingInlineStart={revealed && !wrap ? distance : 0}
              transform={[{ translateX: sign * shift }]}
            >
              <RowBody
                {...props}
                onOpen={
                  onOpen &&
                  (() => {
                    if (!swiped.current) {
                      dismiss()
                      onOpen()
                    }
                  })
                }
              />
            </View>
          )}
        </View>
        {enabled && (
          <PresentationButton
            ref={trigger}
            backgroundColor="transparent hover:background-press press:background-press"
            outlineOffset={-3}
            minWidth={48}
            minHeight={48}
            aria-expanded={open}
            aria-label={title}
            testID={testID && testID + '-toggle'}
            onPress={() => setOpen(!open)}
            {...(!isWeb && {
              accessibilityActions: [{ name: 'action', label: action.title }],
              onAccessibilityAction: ({ nativeEvent }) => {
                if (nativeEvent.actionName === 'action') execute()
              },
            })}
          >
            <ControlSymbol name="more" size={20} />
          </PresentationButton>
        )}
      </View>
      {revealed && wrap && <View padding={8}>{button}</View>}
      {!isWeb && revealed && <RowOutside row={root} dismiss={dismiss} />}
    </View>
  )
}
