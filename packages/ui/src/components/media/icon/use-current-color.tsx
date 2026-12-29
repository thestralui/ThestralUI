'use client'

import type { ColorTokens, UnionableString } from '../../../styling/types/types'
import type { Variable } from '../../../../../core/src/style/config/schema'
import { getVariable } from '../../../styling/createVariable'
import { useTheme } from '../../../styling/theme/useTheme'
import type { TextStyle } from '../../../styling/types/native'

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
