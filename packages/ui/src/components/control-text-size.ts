const small = { fontSize: 'sm', lineHeight: 'sm' } as const

// The label size variant shared by Select options, native Select and tab triggers.
export const controlTextSize = {
  xs: { fontSize: 'xs', lineHeight: 'xs' },
  sm: small,
  md: small,
  lg: { fontSize: 'base', lineHeight: 'base' },
  xl: { fontSize: 'lg', lineHeight: 'lg' },
  true: small,
} as const
