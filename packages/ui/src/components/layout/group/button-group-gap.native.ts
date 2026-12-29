import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { isValidElement, type ReactNode } from 'react'
import { PixelRatio, Platform } from '../../../styling/ports/native-host'

// MaterialButtonGroup's standard style leaves space between independently
// rounded buttons. A connected group of drawn items keeps its shared edges.
export function buttonGroupGap(children: ReactNode[], itemType: React.ElementType) {
  if (Platform.OS !== 'android' || children.length < 2) return
  for (const item of children) {
    if (!isValidElement<{ children: ReactNode }>(item) || item.type !== itemType) return
    const button = item.props.children
    if (
      !isThestralUIElement(button) ||
      button.type.staticConfig.displayName !== 'ButtonFrame' ||
      shouldRenderNativePlatform(button.props.native) !== 'android'
    )
      return
  }
  return PixelRatio.roundToNearestPixel(12)
}
