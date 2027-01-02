'use client'

import { CloseMark } from '../../media/icon/control-symbol'
import { useEffect, useRef, useState } from 'react'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useDragSession } from '../../../behaviors/gestures/drag-session'
import { RemoveScroll } from '../../../behaviors/layering/RemoveScroll'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import { useWindowDimensions } from '../../../hooks/use-window-dimensions'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { DrawerHost } from '../../../runtime/ports/drawer'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { ScrollView } from '../../layout/scroll-view'
import { Dialog } from '../dialog'
import { useDialogInsets } from '../dialog/dialog-presentation'
import {
  useNativeFocusEnter,
  useNativeFocusReturn,
} from '../dialog/use-native-focus-return'
import { drawerWidth } from './drawer.model'
import type { DrawerProps } from './drawer.types'

export function Drawer(props: DrawerProps) {
  const { label, testID, disabled, dismissOnBackdrop = true, side = 'start' } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const left = (side === 'start') === (direction === 'ltr')
  const viewport = useWindowDimensions()
  const width = drawerWidth(props.width ?? 320, viewport.width, useAccessibleLayout())
  const insets = useDialogInsets()
  const typography = useControlTypography('title')
  const action = useControlTypography('label')
  const show = useLeafMessage('drawer.open', 'Open {label}', { label })
  const hide = useLeafMessage('drawer.close', 'Close {label}', { label })
  const [value, setValue] = useControllableState({
    prop: props.open,
    defaultProp: props.defaultOpen ?? false,
    notifyOnEdit: true,
    onChange: props.onOpenChange,
  })
  const open = !disabled && value
  const pending = useRef<boolean | undefined>(undefined)
  const change = useEvent((next: boolean) => {
    if ((next && disabled) || next === (pending.current ?? value)) return
    pending.current = next
    setValue(next)
    queueMicrotask(() => {
      if (pending.current === next) pending.current = undefined
    })
  })
  useEffect(() => {
    if (disabled && value) change(false)
  }, [disabled, value, change])
  const close = useEvent(() => change(false))
  const trigger = useRef<View>(null)
  const panel = useRef<View>(null)
  const closer = useRef<View>(null)
  const mark = useNativeFocusReturn(system && open, trigger)
  useNativeFocusEnter(system && open, closer, panel)
  const [offset, setOffset] = useState(0)
  const dragging = useRef(false)
  const sign = left ? -1 : 1
  const drag = useDragSession({
    axis: 'x',
    disabled: system || !open,
    owner: left,
    onStart() {
      dragging.current = true
    },
    onMove({ dx }) {
      setOffset(sign * Math.min(width, Math.max(0, dx * sign)))
    },
    onEnd({ dx, vx }) {
      dragging.current = false
      setOffset(0)
      if (dx * sign >= width / 3 || vx * sign >= 600) close()
    },
    onCancel() {
      dragging.current = false
      setOffset(0)
    },
  })
  const opener = (
    <Button
      ref={trigger}
      native={system}
      type="button"
      disabled={disabled}
      textProps={isWeb || !system ? action.text : undefined}
      aria-haspopup="dialog"
      aria-expanded={open}
      testID={testID && testID + '-open'}
      {...(system && {
        onPress: () => {
          mark()
          change(true)
        },
      })}
    >
      {show}
    </Button>
  )
  const content =
    open &&
    drag.wrap(
      <View
        ref={panel}
        testID={testID && testID + '-panel'}
        direction={direction}
        {...drag.handlers}
        {...insets}
        height="100%"
        width="100%"
        backgroundColor="background"
        transform={[{ translateX: offset }]}
        {...(!isWeb && { accessibilityViewIsModal: true })}
      >
        <View
          flexDirection="row"
          alignItems="center"
          gap={12}
          padding={16}
          flexWrap="wrap"
        >
          <Text
            role="heading"
            aria-level={2}
            {...typography.text}
            color="color"
            flexGrow={1}
            flexShrink={1}
            overflowWrap="anywhere"
          >
            {label}
          </Text>
          <Button
            ref={closer}
            native={system}
            circular={system}
            variant={system ? 'quiet' : undefined}
            type="button"
            minWidth={48}
            minHeight={48}
            icon={!isWeb && system ? 'close' : undefined}
            testID={testID && testID + '-close'}
            aria-label={hide}
            onPress={close}
          >
            {(isWeb || !system) && <CloseMark />}
          </Button>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" flex={1}>
          <View padding={16} gap={12}>
            {props.renderPanel(close)}
          </View>
        </ScrollView>
      </View>
    )
  return (
    <View
      testID={testID}
      flex={system && isAndroid && !isWeb ? 1 : undefined}
      style={props.style}
      direction={direction}
    >
      {system ? (
        <DrawerHost
          open={open}
          direction={direction}
          left={left}
          label={label}
          width={width}
          testID={testID}
          onOpenChange={change}
          dismissOnBackdrop={dismissOnBackdrop}
          panel={<RemoveScroll enabled={open}>{content}</RemoveScroll>}
        >
          {opener}
          {props.children}
        </DrawerHost>
      ) : (
        <Dialog native={false} open={open} onOpenChange={change} modal>
          <Dialog.Trigger asChild>{opener}</Dialog.Trigger>
          {props.children}
          <Dialog.Portal
            alignItems={left ? 'flex-start' : 'flex-end'}
            direction="ltr"
            paddingTop={0}
            paddingBottom={0}
            paddingLeft={0}
            paddingRight={0}
          >
            {dismissOnBackdrop ? (
              <Dialog.Overlay
                backgroundColor="black"
                opacity={0.38}
                testID={testID && testID + '-backdrop'}
              />
            ) : (
              <View
                position="absolute"
                inset={0}
                backgroundColor="black"
                opacity={0.38}
                testID={testID && testID + '-backdrop'}
              />
            )}
            <Dialog.Content
              aria-label={label}
              width={width}
              maxWidth="100%"
              height={isWeb ? '100%' : viewport.height}
              maxHeight="100%"
              onEscapeKeyDown={(event) => {
                if (dragging.current) {
                  event.cancel()
                  drag.release()
                }
              }}
              onPointerDownOutside={(event) => {
                if (!dismissOnBackdrop) event.cancel()
              }}
            >
              {content}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      )}
    </View>
  )
}
