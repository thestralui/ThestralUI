// Existing authored packs can omit the disabled stroke. Generated packs always supply it.
export type AuthoredTheme<T> = Omit<T, 'border-color-disabled'> & {
  'border-color-disabled'?: string
}
