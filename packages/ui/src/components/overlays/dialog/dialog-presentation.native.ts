export {
  NativePortalHost,
  controlText as dialogTitleText,
} from '../../../styling/ports/native-controls'
import { hasTextFeature } from '../../../runtime/ports/text-features'
import {
  Keyboard,
  StyleSheet,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from '../../../styling/ports/native-host'
import { useState, useEffect, useSyncExternalStore } from 'react'
import { getSafeArea } from '../../../styling/ports/native-controls'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { isAndroid, isIos } from '../../../runtime/environment'
import { SystemLabel } from '../../../styling/systemLabel'
import { cloneElement, createElement, type ReactElement } from 'react'
import { ScrollView } from '../../layout/scroll-view'

// Bound the drawn card at the portal frame. A system dialog and an adapted
// sheet already own their scrolling viewport.
export function dialogViewport(
  card: ReactElement<{ style?: StyleProp<ViewStyle> }>,
  open: boolean
): ReactElement {
  // A percentage inside a shrink-wrapped ScrollView is applied a second time
  // after measuring the text. Size the viewport against the portal instead.
  const style = StyleSheet.flatten(card.props.style)
  const maxWidth = style?.maxWidth
  const width = style?.width
  const relativeMax = typeof maxWidth === 'string' && maxWidth.endsWith('%')
  const relativeWidth = typeof width === 'string' && width.endsWith('%')
  if (relativeMax || relativeWidth) {
    card = cloneElement(card, {
      style: {
        ...style,
        ...(relativeMax && { maxWidth: '100%' }),
        ...(relativeWidth && { width: '100%' }),
      },
    })
  }
  return createElement(
    ScrollView,
    {
      style: {
        zIndex: 2,
        maxWidth: relativeMax ? maxWidth : '100%',
        ...(relativeWidth && { width }),
        maxHeight: '100%',
        flexGrow: 0,
        flexShrink: 1,
      },
      keyboardShouldPersistTaps: 'handled',
      bounces: false,
      pointerEvents: open ? 'auto' : 'none',
    },
    card
  )
}

// UIKit already insets its scrolling body. Material owns the window, but
// leaves all spacing inside a custom dialog view to the application.
export const dialogContentInset = isAndroid ? { padding: 24 } : {}

// On iOS the sheet's plain title is a centered UIKit body label. Delegate
// baseline alignment to UILabel while retaining the heading and its native ID.
export function dialogSystemTitle(props: Record<string, any>, nativeID: string) {
  if (
    !isIos ||
    !hasTextFeature(getNativeCapabilities(), 'plainLabels') ||
    typeof props.children !== 'string'
  )
    return
  for (const prop in props)
    if (prop !== 'children' && prop !== 'data-disable-theme' && prop !== 'testID') return
  return createElement(SystemLabel, {
    text: props.children,
    heading: true,
    nativeID,
    testID: props.testID,
  })
}

// A percentage belongs to the sheet, not to its unbounded scrolling body.
// UIKit recognizes 50% and 100% as its own medium and large detents.
export function dialogDetent(height: unknown) {
  if (!isIos || typeof height !== 'string' || !height.endsWith('%')) return
  const value = Number(height.slice(0, -1))
  if (value > 0 && value <= 100) return [{ type: 'percent' as const, value }]
}

// Material headlineSmall and UIKit body. Styled text accepts unitless
// leading, so retain the ratio when a caller overrides just the font size.
const headlineSmall = { family: 'sans-serif', size: 24, line: 32 } as const
const body = { family: 'System', size: 17, line: 22 } as const
const title = isAndroid ? headlineSmall : body

function iosTitle() {
  // The static evaluation host has no UIKit colour resolver.
  const { PlatformColor } =
    require('../../../styling/ports/native-host') as typeof import('../../../styling/ports/native-host')
  return { textAlign: 'center' as const, color: PlatformColor?.('labelColor') ?? 'color' }
}

export const dialogTitleStyle = {
  fontFamily: title.family,
  fontSize: title.size,
  lineHeight: title.line / title.size,
  fontWeight: '400',
  letterSpacing: 0,
  ...(isIos && iosTitle()),
} as const

export function useDialogInsets() {
  const { height } = useWindowDimensions()
  const [keyboardTop, setKeyboardTop] = useState(() => Keyboard.metrics?.()?.screenY)
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) =>
      setKeyboardTop(event.endCoordinates.screenY)
    )
    const frame = Keyboard.addListener('keyboardDidChangeFrame', (event) =>
      setKeyboardTop(event.endCoordinates.screenY)
    )
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardTop(undefined))
    return () => {
      show.remove()
      frame.remove()
      hide.remove()
    }
  }, [])
  const area = getSafeArea()
  const { left, right, top, bottom } = useSyncExternalStore(
    area.subscribe,
    area.getInsets,
    area.getInsets
  )
  return {
    paddingLeft: left,
    paddingRight: right,
    paddingTop: top,
    // Android resize can already have moved the bottom of the window.
    paddingBottom: Math.max(bottom, height - (keyboardTop ?? height)),
  }
}
