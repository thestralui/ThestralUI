import { getNativeCapabilities } from '../runtime/ports/control-mode'
import { getVariableValue } from '../styling/createVariable'
import { normalizeColor } from '../../../core/src/style/to-css/normalizeColor'
import { useTheme } from '../styling/theme/useTheme'
import { useMedia } from '../styling/media/useMediaSubscription'
import { useThemeScheme } from '../styling/theme/useThemeName'
import { processColor, type ViewStyle } from '../styling/ports/native-host'

export function useSystemAccent(fallback = true) {
  const theme = useTheme()
  const accent =
    theme.accent?.val ?? (fallback ? theme['accent-background']?.val : undefined)
  return accent == null ? undefined : (processColor(accent) ?? undefined)
}

export function useMaterialColor(value: string | undefined) {
  const theme = useTheme()
  const media: Readonly<Record<string, boolean | undefined>> = useMedia()
  const scheme = useThemeScheme()
  if (value == null) return
  const clauses = String(value).split(/\s+(?=[\w-]+:)/)
  let token: string | undefined
  for (const clause of clauses) {
    const parts = clause.split(':')
    const color = parts.pop()
    if (
      parts.every(
        (key) =>
          key === 'default' ||
          key === 'native' ||
          key === getNativeCapabilities().platform ||
          key === scheme ||
          media[key]
      )
    )
      token = color
  }
  if (!token) return
  const match = /^([^/]+)\/(\d{1,3}(?:\.\d+)?)$/.exec(token)
  const key = match?.[1] ?? token
  // UIKit may give glass content a different appearance. Pin theme tokens to the authored palette.
  const color = theme[key]?.val ?? getVariableValue(key, 'color')
  return match ? normalizeColor(color, Number(match[2]) / 100) : color
}

// Layout and corner geometry belong to the host. UIKit draws the material and its press state.
export function nativeGlassLayout(style: ViewStyle, button = false): ViewStyle {
  const frame = { ...style }
  for (const property of Object.keys(frame) as (keyof ViewStyle)[]) {
    if (
      /^(background|experimental_background|shadow|boxShadow|elevation|filter|backdropFilter)/.test(
        property
      ) ||
      (!button &&
        property.startsWith('outline') &&
        !frame.outlineStyle &&
        !frame.outlineColor) ||
      (button &&
        (property.startsWith('padding') ||
          property.startsWith('border') ||
          property === 'overflow')) ||
      (property.startsWith('border') &&
        !property.endsWith('Radius') &&
        property !== 'borderCurve')
    )
      delete frame[property]
  }
  return frame
}

export const isSystemGlassPlatform = () => getNativeCapabilities().liquidGlassActive

// Expo integer props consume signed Android ARGB, including opaque colors.
export function materialARGB(color: Parameters<typeof processColor>[0]) {
  const value = processColor(color)
  return typeof value === 'number' ? value | 0 : undefined
}
