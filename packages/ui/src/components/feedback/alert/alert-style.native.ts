import { isAndroid } from '../../../runtime/environment'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import type { AlertSize, AlertVariant } from './alert.parts'

// Inline messages keep a quiet surface and neutral reading text. Reserve the
// stronger semantic ink for the symbol and controls within each message.
const surfaces = {
  info: isAndroid ? ['#f3edf7', '#211f26'] : ['#f2f2f7', '#1c1c1e'],
  success: ['#e9f6ed', '#142d20'],
  warning: ['#fff4de', '#352a17'],
  danger: isAndroid ? ['#ffdad6', '#49201f'] : ['#ffefee', '#381f20'],
} as const
const padding = { sm: 10, md: 12, lg: 16 }
const typeSize = { sm: 14, md: 15, lg: 16 }

export function useAlertStyle(size: AlertSize, variant: AlertVariant) {
  const dark = useThemeScheme() === 'dark'
  const body = typeSize[size]
  const target = isAndroid ? 48 : 44
  return {
    frame: {
      alignItems: 'center',
      borderWidth: 0,
      borderRadius: isAndroid ? 16 : 14,
      backgroundColor: surfaces[variant][dark ? 1 : 0],
      padding: padding[size],
      gap: 12,
    },
    title: {
      color: dark ? '#f2f2f7' : '#1c1c1e',
      fontWeight: isAndroid ? '500' : '600',
      fontSize: body + 1,
      lineHeight: `${body + 6}px`,
    },
    description: {
      color: dark ? '#d1d1d6' : '#3a3a3c',
      fontSize: body,
      lineHeight: `${body + 5}px`,
    },
    content: { gap: 8, alignItems: 'flex-start' },
    message: { gap: 3, alignSelf: 'stretch' },
    dismiss: { minWidth: target, minHeight: target },
    closeColor: dark ? '#d1d1d6' : '#3a3a3c',
    closeSize: isAndroid ? 24 : 20,
  } as const
}
