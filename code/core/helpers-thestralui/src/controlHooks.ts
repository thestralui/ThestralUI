'use client'

import {
  getVariable,
  isAndroid,
  isWeb,
  useMedia,
  useTheme,
  useThemeScheme,
  type ColorTokens,
  type ComponentSize,
  type UnionableString,
  type Variable,
} from '@thestralui/web'
import type { TextStyle } from '@thestralui/react-native-types'

export const useCurrentColor = (colorProp: ColorProp) => {
  const theme = useTheme()
  const out = colorProp
    ? getVariable(colorProp)
    : theme[colorProp as any]?.get() || theme.color?.get()
  return out
}

export type ColorProp =
  | UnionableString
  | Variable
  | ColorTokens
  | TextStyle['color']
  | undefined

// Resolve non-style consumers of a control preset with the active media and
// platform. The styled frame still receives the original conditional value.
export function useControlSize(value: unknown) {
  const media = useMedia()
  const scheme = useThemeScheme()
  if (value == null || typeof value === 'boolean') return value ?? 'md'
  const platform = isWeb ? 'web' : isAndroid ? 'android' : 'ios'
  const clauses =
    typeof value === 'string'
      ? value.split(/\s+/).map((clause) => {
          const parts = clause.split(':')
          const size = parts.pop()
          return [parts.join(':') || 'default', size] as const
        })
      : Object.entries(value)
  let active: ComponentSize | boolean = 'md'
  for (const [conditions, branch] of clauses) {
    if (
      conditions
        .split(':')
        .every(
          (key) =>
            key === 'default' ||
            key === platform ||
            (!isWeb && key === 'native') ||
            key === scheme ||
            media[key]
        )
    ) {
      if (typeof branch === 'string') active = branch as ComponentSize
      else if (typeof branch === 'boolean') active = branch
    }
  }
  return active
}
