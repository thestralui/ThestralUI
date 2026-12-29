'use client'

import { isAndroid, isIos } from '../../../runtime/environment'
import { useTheme } from '../../../styling/theme/useTheme'
import { View } from '../../../styling/View'
import type { ControlSymbolProps } from './control-symbol-types'
import { SystemSymbol } from './system-symbol.native'

export { SystemSymbol }
export type { SymbolEffect, SystemSymbolProps } from './system-symbol-types'

const symbols = {
  left: 'chevron.left',
  right: 'chevron.right',
  up: 'chevron.up',
  down: 'chevron.down',
  close: 'xmark',
  check: 'checkmark',
  more: 'ellipsis',
  plus: 'plus',
  minus: 'minus',
} as const

// A removable Chip or Toast reserves an exact square for its decorative mark.
export function CloseMark({
  size = 16,
  color = 'color',
}: Omit<ControlSymbolProps, 'name'>) {
  if (!isAndroid)
    return <ControlGlyph name="close" size={size} color={color} fitToFrame />
  // This is the skin's decoration, independent of the native control icon set.
  const stroke = {
    position: 'absolute',
    width: size * 0.78,
    height: Math.max(1, size / 9),
    backgroundColor: color,
  } as const
  return (
    <View
      testID="symbol-close"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      width={size}
      height={size}
      flexShrink={0}
      alignItems="center"
      justifyContent="center"
    >
      <View {...stroke} rotate="45deg" />
      <View {...stroke} rotate="-45deg" />
    </View>
  )
}

export function ControlSymbol(props: ControlSymbolProps) {
  // The slot stays square as Dynamic Type grows. Scaled SF Symbol alignment
  // insets would otherwise leave less room for the glyph at larger text sizes.
  return <ControlGlyph {...props} fitToFrame={isIos} />
}

function ControlGlyph({
  name,
  size = 16,
  color = 'color',
  fitToFrame,
}: ControlSymbolProps & { fitToFrame?: boolean }) {
  const theme = useTheme()
  const ink = typeof color === 'string' ? (theme[color]?.val ?? color) : color
  return (
    <SystemSymbol
      name={symbols[name]}
      fitToFrame={fitToFrame}
      size={size}
      color={ink}
      testID={'symbol-' + name}
    />
  )
}
