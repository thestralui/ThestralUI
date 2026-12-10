import { navRadius } from './navigationMetrics'
import { normalizeColor } from '@thestralui/web'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type SyntheticEvent,
} from 'react'
import type {
  GestureResponderEvent,
  PressableProps,
  StyleProp,
  ViewStyle,
} from 'react-native'
import type { NavigationPressEvent } from './tabRouter'
import { useNativeNavigationTheme } from './index'
import { Platform, Pressable, StyleSheet, View } from './navigationPrimitives'

type PressEvent = GestureResponderEvent | SyntheticEvent<HTMLElement>

export function isTabPress(event: PressEvent): event is NavigationPressEvent {
  return (
    'touchHistory' in event ||
    ('button' in event &&
      typeof HTMLAnchorElement !== 'undefined' &&
      event.currentTarget instanceof HTMLAnchorElement)
  )
}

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
  style?: StyleProp<ViewStyle>
  prominent?: boolean
  selected?: boolean
  revealInTabStrip?: boolean
  circular?: boolean
  tonal?: boolean
  foregroundColor?: string
  href?: string
}

/** A shared state layer for the drawn bar, sidebar and tab destinations. */
export function NavigationButton({
  children,
  onPress,
  onFocusChange,
  style,
  prominent,
  selected,
  revealInTabStrip,
  circular,
  tonal,
  foregroundColor,
  href,
  ...props
}: Props) {
  const {
    theme: { colors },
    surfaces,
  } = useNativeNavigationTheme()
  const anchor = useRef<ComponentRef<typeof Pressable>>(null)
  const reveal = useCallback(() => {
    if (
      revealInTabStrip &&
      typeof HTMLElement !== 'undefined' &&
      anchor.current instanceof HTMLElement
    ) {
      anchor.current.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }, [revealInTabStrip])
  useEffect(() => {
    if (selected) reveal()
  }, [selected, reveal])
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const android = Platform.OS === 'android'
  const webAnchor = Platform.OS === 'web' && href != null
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
        accessibilitySelected: props.accessibilityState?.selected,
        accessibilityCurrent: link && selected ? 'page' : undefined,
      })}
      {...(webAnchor && {
        href,
        'aria-current': link && selected ? ('page' as const) : undefined,
      })}
      onPress={activate}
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
      {...(android && {
        android_ripple: {
          color: normalizeColor(
            prominent ? colors.card : (foregroundColor ?? colors.text),
            0.1
          ),
          ...(circular && { borderless: true, radius: navRadius.action }),
        },
      })}
      style={({ pressed }) => [
        styles.control,
        style,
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
  // Android clips child drawing to a rounded view. A ripple drawn on the
  // pressable's own background otherwise reaches the corners of its hit box.
  return android && (tonal || circular) ? (
    <View collapsable={false} style={styles.roundedClip}>
      {control}
    </View>
  ) : (
    control
  )
}

const styles = StyleSheet.create({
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
})
