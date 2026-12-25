import { isAndroid, useThemeScheme } from '@thestralui/core'
import { ListItemAccessoryContext } from '@thestralui/list-item'
import { useContext } from 'react'

const sizes = { small: -2, medium: 0, large: 2 }

export function useCountStyle(size: keyof typeof sizes, allowAccessory: boolean) {
  const dark = useThemeScheme() === 'dark'
  const accessory = useContext(ListItemAccessoryContext)
  // SwiftUI lists show the count as secondary text at the trailing edge.
  // Keep standalone notification counts and overlays on their colored pill.
  if (!isAndroid && accessory && allowAccessory) {
    return {
      frame: {
        alignSelf: 'center',
        backgroundColor: 'transparent',
        paddingHorizontal: 0,
        paddingVertical: 0,
      },
      label: {
        fontFamily: 'System',
        fontSize: 17 + sizes[size],
        fontWeight: '400',
        lineHeight: `${22 + sizes[size]}px`,
        color: dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)',
      },
    } as const
  }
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
      // Material 3's LabelSmall tracks numerals by half a scaled point.
      ...(isAndroid && { letterSpacing: 0.5 }),
      lineHeight: `${diameter}px`,
      includeFontPadding: false,
      color: isAndroid && dark ? '#601410' : '#ffffff',
    },
  } as const
}
