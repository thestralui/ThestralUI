import type { GlassButtonProps } from '../../surfaces/glass/glass.types'
import type { TypographyRole } from '../../../styling/typography/typographyTokens'
import { useControlTypography } from '../../../styling/typography/useControlTypography'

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
