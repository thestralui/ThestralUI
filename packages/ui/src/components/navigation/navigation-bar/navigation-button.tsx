import { navRadius } from '../navigation-stack/navigation-stack.model'
import { normalizeColor } from '../../../runtime/environment'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
  type ReactNode,
  type SyntheticEvent,
} from 'react'
import type {
  ColorValue,
  TextStyle,
  TextLayoutEvent,
  GestureResponderEvent,
  PressableProps,
  StyleProp,
  ViewStyle,
} from '../../../styling/ports/native-host'
import { useNativeNavigationTheme } from '../navigation-stack/use-native-navigation-theme'
import { Platform, Pressable, View } from '../navigation-stack/navigation-primitives'

export type {
  ColorValue,
  GestureResponderEvent,
  StyleProp,
  TextLayoutEvent,
  TextStyle,
  ViewStyle,
}
export type PressEvent =
  | GestureResponderEvent
  | SyntheticEvent<React.ComponentRef<'span'>>

type Props = Pick<
  PressableProps,
  | 'accessibilityLabel'
  | 'accessibilityState'
  | 'accessibilityRole'
  | 'disabled'
  | 'testID'
> & {
  children: ReactNode
  onPress: (event: PressEvent) => void
  onLongPress?: PressableProps['onLongPress']
  onFocusChange?: (focused: boolean) => void
  /** A smaller Android surface inside the hit target draws its own state layer. */
  onInsetPressChange?: (pressed: boolean) => void
  style?: StyleProp<ViewStyle>
  prominent?: boolean
  selected?: boolean
  current?: boolean
  revealInTabStrip?: boolean
  onReveal?: (node: unknown) => void
  circular?: boolean
  /** Keep the native ripple visible over an opaque inset icon. */
  foregroundRipple?: boolean
  /** Mask Android state layers without imposing a fixed size on text actions. */
  clipAction?: boolean
  /** Keep the Android ripple mask concentric with a rounded portrait. */
  clipRadius?: number
  tonal?: boolean
  foregroundColor?: string
  href?: string
  render?: React.ReactElement
}

/** A shared state layer for the drawn bar, sidebar and tab destinations. */
export function NavigationButton({
  children,
  onPress,
  onFocusChange,
  onInsetPressChange,
  style,
  prominent,
  selected,
  current,
  revealInTabStrip,
  onReveal,
  circular,
  foregroundRipple,
  clipAction,
  clipRadius,
  tonal,
  foregroundColor,
  href,
  render,
  ...props
}: Props) {
  const {
    theme: { colors },
    surfaces,
  } = useNativeNavigationTheme()
  const anchor = useRef<ComponentRef<typeof Pressable>>(null)
  const reveal = useCallback(() => {
    if (revealInTabStrip) onReveal?.(anchor.current)
  }, [revealInTabStrip, onReveal])
  useEffect(() => {
    if (selected) reveal()
  }, [selected, reveal])
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const android = Platform.OS === 'android'
  const clip =
    android && clipRadius !== undefined
      ? { borderRadius: clipRadius, flexShrink: 0 }
      : undefined
  const webAnchor = Platform.OS === 'web' && (href != null || !!render)
  const link = webAnchor && href !== ''
  const hoverFill = foregroundColor
    ? normalizeColor(foregroundColor, 0.08)
    : surfaces.hover
  const pressFill = foregroundColor
    ? normalizeColor(foregroundColor, 0.12)
    : surfaces.press
  const selectedFill = foregroundColor
    ? normalizeColor(foregroundColor, 0.12)
    : surfaces.selected
  const restingFill = tonal ? selectedFill : 'transparent'
  const restingOutline = tonal ? (foregroundColor ?? colors.inactive) : 'transparent'
  function activate(event: PressEvent) {
    if (webAnchor) {
      if (
        link &&
        (('metaKey' in event && event.metaKey) ||
          ('altKey' in event && event.altKey) ||
          ('ctrlKey' in event && event.ctrlKey) ||
          ('shiftKey' in event && event.shiftKey) ||
          ('button' in event && typeof event.button === 'number' && event.button > 0))
      )
        return
      event.preventDefault()
    }
    onPress(event)
  }
  const control = (
    <Pressable
      ref={anchor}
      {...props}
      {...(Platform.OS === 'web' && {
        accessibilityExpanded: props.accessibilityState?.expanded,
        accessibilitySelected:
          props.accessibilityRole === 'tab'
            ? props.accessibilityState?.selected
            : undefined,
        accessibilityPressed:
          props.accessibilityRole === 'button'
            ? props.accessibilityState?.selected
            : undefined,
        accessibilityCurrent: current ? 'page' : undefined,
        'aria-current': current ? ('page' as const) : undefined,
      })}
      {...(webAnchor && { href, render })}
      onPress={render ? undefined : activate}
      onFocus={() => {
        reveal()
        setFocused(true)
        onFocusChange?.(true)
      }}
      onBlur={() => {
        setFocused(false)
        onFocusChange?.(false)
      }}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      {...(android &&
        onInsetPressChange && {
          onPressIn: () => onInsetPressChange(true),
          onPressOut: () => onInsetPressChange(false),
        })}
      {...(android &&
        !onInsetPressChange && {
          android_ripple: {
            color: normalizeColor(
              prominent ? colors.card : (foregroundColor ?? colors.text),
              0.1
            ),
            ...(circular && { borderless: true, radius: navRadius.action }),
            ...(foregroundRipple && { foreground: true }),
          },
        })}
      style={({ pressed }) => [
        styles.control,
        // The router supplies native style arrays to the platform-specific host.
        style as ComponentProps<typeof View>['style'],
        clip,
        {
          ...(link && { color: colors.text, textDecorationLine: 'none' }),
          borderColor: focused ? (foregroundColor ?? colors.text) : restingOutline,
          backgroundColor: prominent
            ? colors.text
            : pressed && !android
              ? pressFill
              : hovered
                ? link
                  ? `color-mix(in srgb, ${colors.text} ${selected ? 16 : 8}%, transparent)`
                  : hoverFill
                : selected
                  ? link
                    ? `color-mix(in srgb, ${colors.text} 12%, transparent)`
                    : selectedFill
                  : restingFill,
          opacity: props.disabled
            ? 0.48
            : prominent && !android && pressed
              ? 0.72
              : prominent && !android && hovered
                ? 0.86
                : 1,
        },
      ]}
    >
      {children}
    </Pressable>
  )
  // Android clips child drawing to a rounded view. The native focus highlight
  // and ripple can reach the corners even when the pressable clips its content.
  return android && (clipAction || tonal || circular || clip) ? (
    <View
      collapsable={false}
      style={clip ? { ...styles.roundedClip, ...clip } : styles.roundedClip}
    >
      {control}
    </View>
  ) : (
    control
  )
}

const styles = {
  roundedClip: { borderRadius: navRadius.action, overflow: 'hidden', flexShrink: 1 },
  control: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: navRadius.action,
    borderWidth: 2,
    overflow: 'hidden',
    minHeight: 48,
    minWidth: 48,
  },
} as const
