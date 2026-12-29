import type { GlassButtonProps } from './types'
import type { TypographyRole } from '@thestralui/web/typography'
import { useControlTypography } from './controlTypography'

export { useControlTypography }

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
