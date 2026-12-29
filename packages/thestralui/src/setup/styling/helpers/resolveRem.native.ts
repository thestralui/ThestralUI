import { PixelRatio } from '@thestralui/native/rendering/primitives.native'
import { getConfig } from '@thestralui/ui/styling/config'
import { remToPixels } from '@thestralui/core/style/to-native/units'
export { isRemValue } from '@thestralui/core/style/to-native/units'
/**
 * Resolves rem values to pixel values on native platforms.
 * Uses PixelRatio.getFontScale() for layout props (margin, padding, radius).
 * For fontSize, leaves OS scaling to React Native Text component to avoid double-scaling.
 *
 * @param value - A string value containing rem units (e.g. "1.5rem")
 * @param isFontSize - Whether the target property is fontSize
 * @returns The numeric pixel value
 */
export function resolveRem(value: string, isFontSize = false): number {
  let baseFontSize = 16
  try {
    const config = getConfig()
    if (config?.settings?.remBaseFontSize) {
      baseFontSize = config.settings.remBaseFontSize
    }
  } catch {
    // Keep the default font size before configuration is available.
  }
  const scale =
    isFontSize || typeof PixelRatio === 'undefined' || !PixelRatio.getFontScale
      ? 1
      : PixelRatio.getFontScale()
  return remToPixels(value, baseFontSize, scale)
}
