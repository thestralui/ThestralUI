import { getNativeCapabilities } from '@thestralui/constants'
import { getVariableValue, normalizeColor, useTheme } from '@thestralui/core'
import { processColor, type ViewStyle } from 'react-native'
import type { GlassProps } from './types'

export function useSystemAccent(fallback = true) {
  const theme = useTheme()
  const accent =
    theme.accent?.val ?? (fallback ? theme['accent-background']?.val : undefined)
  return accent == null ? undefined : (processColor(accent) ?? undefined)
}

export function useMaterialColor(value: GlassProps['tint']) {
  const theme = useTheme()
  if (value == null) return
  const token = String(value)
  const match = /^([^/]+)\/(\d{1,3})$/.exec(token)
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
      /^(background|experimental_background|outline|shadow|boxShadow|elevation|filter|backdropFilter)/.test(
        property
      ) ||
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
