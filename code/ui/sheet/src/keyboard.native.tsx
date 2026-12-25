import {
  createStyledHOC,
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
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  DeviceInfo,
  Dimensions,
  Platform,
  StatusBar,
  StyleSheet,
  type ViewStyle,
} from 'react-native'

import { SafeAreaFrameContext, SafeAreaInsetsContext } from './useSafeAreaInsets.native'

const safeArea = getSafeArea()
function useLocalFrame() {
  return useContext(SafeAreaFrameContext)
}

function useSafeBottom() {
  // Providers are scoped to individual windows. Prefer their pair of values
  // over a snapshot last published by a sibling or a dismissed modal.
  const [useFrame] = useState(() => safeArea.state.useSafeAreaFrame ?? useLocalFrame)
  const localFrame = useFrame()
  const localInsets = useContext(SafeAreaInsetsContext)
  const globalFrame = useSyncExternalStore(safeArea.subscribe, safeArea.getFrame)
  const globalInsets = useSyncExternalStore(safeArea.subscribe, safeArea.getInsets)
  const frame = localFrame ?? globalFrame
  const inset = (localInsets ?? globalInsets).bottom
  return frame.height && inset ? frame.y + frame.height - inset : Infinity
}

const KeyboardViewport = forwardRef<
  ThestralUIElement,
  GetProps<typeof View> & {
    includeBottomSafeArea?: boolean
    hostRender?: GetProps<typeof View>['render']
  }
>(function KeyboardViewport(
  { style, children, onLayout, hostRender, includeBottomSafeArea = true, ...props },
  forwardedRef
) {
  const host = useRef<ThestralUIElement>(null)
  const ref = useComposedRefs(host, forwardedRef)
  const keyboard = useKeyboardFrame()
  const restingEdge = useSafeBottom()
  const safeEdge = includeBottomSafeArea ? restingEdge : Infinity
  const [inset, setInset] = useState(0)
  const revision = useRef(0)

  const pending = useRef(false)
  const measure = useCallback(() => {
    const request = ++revision.current
    const node = host.current
    if (!node) return
    pending.current = true
    node.measureInWindow((x, y, width, height) => {
      if (request !== revision.current) return
      pending.current = false
      if (node !== host.current) return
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
        // A bottom inset only helps when the keyboard covers that edge.
        (windowY + height <= keyboard.screenY + keyboard.height ||
          keyboard.screenY + keyboard.height >= Dimensions.get('screen').height)
      const edge = crossesKeyboard ? Math.min(keyboard.screenY, safeEdge) : safeEdge
      setInset(Math.max(0, Math.min(height, windowY + height - edge)))
    })
  }, [keyboard, safeEdge])

  useLayoutEffect(() => {
    measure()
    // Scrolling an ancestor moves the window coordinates without changing
    // this view's Yoga layout. Only observe while the keyboard is present.
    const timer = keyboard
      ? setInterval(() => {
          if (!pending.current) measure()
        }, 100)
      : undefined
    // A new immediate measurement invalidates the previous generation.
    // A detached ref rejects outstanding replies on unmount.
    return () => clearInterval(timer)
  }, [measure, keyboard])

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
      render={hostRender}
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

const Frame = styled(
  YStack,
  { displayName: 'KeyboardAvoidingView', flex: 1 },
  { neverFlatten: true }
)

export const KeyboardAvoidingView: typeof import('./KeyboardAvoidingView').KeyboardAvoidingView =
  createStyledHOC(Frame, ({ render, ...props }: GetProps<typeof Frame>, ref) => (
    <Frame {...props} ref={ref} render={<KeyboardViewport hostRender={render} />} />
  ))

export type KeyboardAvoidingViewProps = GetProps<typeof KeyboardAvoidingView>
