import { mediaQueryDefaultActive } from './media'

export const selectionStyles = (theme: Partial<Record<string, string>>) =>
  theme.color5
    ? {
        backgroundColor: theme.color5,
        color: theme.color11,
      }
    : null

export const settings = {
  mediaQueryDefaultActive,
  selectionStyles,
  defaultFont: 'body',
  fastSchemeChange: true as const,
  shouldAddPrefersColorThemes: true as const,
  allowedStyleValues: 'somewhat-strict-web' as const,
  addThemeClassName: 'html' as const,
  onlyAllowShorthands: true as const,
  styleCompat: 'web' as const,
}

export type Settings = typeof settings
