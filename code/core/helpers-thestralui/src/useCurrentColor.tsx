'use client'

import type { ColorTokens, UnionableString, Variable } from '@thestralui/web'
import { getVariable, useTheme } from '@thestralui/web'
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
