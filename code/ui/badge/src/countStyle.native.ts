import { isAndroid, useThemeScheme } from '@thestralui/core'

const sizes = { small: -2, medium: 0, large: 2 }

// Use the same error/on-error pair as Material navigation badges. UIKit
// retains white numerals on system red in both appearances.
export function useCountStyle(size: keyof typeof sizes) {
  const dark = useThemeScheme() === 'dark'
  const diameter = (isAndroid ? 16 : 18) + sizes[size]
  const backgroundColor = isAndroid
    ? dark
      ? '#f2b8b5'
      : '#b3261e'
    : dark
      ? '#ff4245'
      : '#ff383c'
  return {
    frame: {
      backgroundColor,
      minWidth: diameter,
      minHeight: diameter,
      paddingHorizontal: 4,
      paddingVertical: 0,
      borderRadius: 999,
    },
    label: {
      fontSize: (isAndroid ? 11 : 13) + sizes[size],
      fontWeight: '500',
      lineHeight: `${diameter}px`,
      includeFontPadding: false,
      color: isAndroid && dark ? '#601410' : '#ffffff',
    },
  } as const
}
