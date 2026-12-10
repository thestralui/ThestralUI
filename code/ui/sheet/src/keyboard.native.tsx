import {
  useComposedRefs,
  styled,
  View,
  type GetProps,
  type ThestralUIElement,
} from '@thestralui/core'
import { getSafeArea } from '@thestralui/native'
import { YStack } from '@thestralui/stacks'
import { useKeyboardFrame } from '@thestralui/web/keyboard-frame'
import {
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { DeviceInfo, Platform, StatusBar, StyleSheet, type ViewStyle } from 'react-native'

const safeArea = getSafeArea()
function safeBottom(): number {
  const frame = safeArea.getFrame()
  const inset = safeArea.getInsets().bottom
  return frame.height && inset ? frame.y + frame.height - inset : Infinity
}

const KeyboardViewport = forwardRef<
  ThestralUIElement,
  GetProps<typeof View> & { includeBottomSafeArea?: boolean }
>(function KeyboardViewport(
  { style, children, onLayout, includeBottomSafeArea = true, ...props },
  forwardedRef
) {
  const host = useRef<ThestralUIElement>(null)
  const ref = useComposedRefs(host, forwardedRef)
  const keyboard = useKeyboardFrame()
  const restingEdge = useSyncExternalStore(safeArea.subscribe, safeBottom)
  const safeEdge = includeBottomSafeArea ? restingEdge : Infinity
  const [inset, setInset] = useState(0)
  const revision = useRef(0)

  const measure = useCallback(() => {
    const request = ++revision.current
    const node = host.current
    node?.measureInWindow((x, y, width, height) => {
      if (request !== revision.current || node !== host.current) return
      // Fabric subtracts the top system bar from Android measurements outside edge-to-edge mode.
      const windowY =
        Platform.OS === 'android' && DeviceInfo.getConstants().isEdgeToEdge === false
          ? y + (StatusBar.currentHeight ?? 0)
          : y
      const crossesKeyboard =
        keyboard &&
        keyboard.height > 0 &&
        x < keyboard.screenX + keyboard.width &&
        x + width > keyboard.screenX &&
        windowY < keyboard.screenY + keyboard.height
      const edge = crossesKeyboard ? Math.min(keyboard.screenY, safeEdge) : safeEdge
      setInset(Math.max(0, Math.min(height, windowY + height - edge)))
    })
  }, [keyboard, safeEdge])

  useLayoutEffect(() => {
    measure()
  }, [measure])

  // Keep the measured host stable. Its own sizing and padding stay in Yoga;
  // the content host lays out the children above the reserved bottom edge.
  const {
    alignContent,
    alignItems,
    flexDirection,
    flexWrap,
    justifyContent,
    gap,
    rowGap,
    columnGap,
    ...frameStyle
  } = StyleSheet.flatten(style as ViewStyle) ?? {}
  return (
    <View
      {...props}
      ref={ref}
      collapsable={false}
      style={frameStyle}
      onLayout={(event) => {
        onLayout?.(event)
        measure()
      }}
    >
      <View
        style={{
          flex: 1,
          marginBottom: inset,
          alignContent,
          alignItems,
          flexDirection,
          flexWrap,
          justifyContent,
          gap,
          rowGap,
          columnGap,
        }}
      >
        {children}
      </View>
    </View>
  )
})

export const KeyboardAvoidingView: typeof import('./KeyboardAvoidingView').KeyboardAvoidingView =
  styled(
    YStack,
    { displayName: 'KeyboardAvoidingView', flex: 1, render: <KeyboardViewport /> },
    { neverFlatten: true }
  )

export type KeyboardAvoidingViewProps = GetProps<typeof KeyboardAvoidingView>
