import type { GlassButtonProps } from './types'
import { useMemo } from 'react'
import {
  getTypography,
  useTypographyOptions,
  type TypographyRole,
} from '@thestralui/web/typography'

export function useControlTypography(role: TypographyRole = 'label') {
  const options = useTypographyOptions()
  return useMemo(() => {
    const { style, textProps, ...token } = getTypography(role, options)
    if (options.boldText && options.platform === 'ios') {
      style.fontWeight = options.roles?.[role]?.weight ?? getTypography(role).weight
    }
    return {
      // UIKit system fonts already apply the device's Bold Text preference.
      token: options.boldText
        ? {
            ...token,
            baseWeight: options.roles?.[role]?.weight ?? getTypography(role).weight,
          }
        : token,
      style,
      // Styled text uses unitless leading on every platform.
      text: {
        ...textProps,
        style: { ...style, lineHeight: token.lineHeight / token.size },
      },
    }
  }, [role, options])
}

const titleRoles = {
  xs: 'caption',
  sm: 'footnote',
  md: 'label',
  lg: 'body',
  xl: 'title',
} as const satisfies Record<NonNullable<GlassButtonProps['size']>, TypographyRole>

export function useButtonTypography({
  size = 'md',
  typographyRole,
}: Pick<GlassButtonProps, 'size' | 'typographyRole'>) {
  return useControlTypography(typographyRole ?? titleRoles[size])
}
