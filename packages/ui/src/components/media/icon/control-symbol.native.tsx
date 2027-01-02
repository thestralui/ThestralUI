'use client'

import { isAndroid, isIos } from '../../../runtime/environment'
import { useTheme } from '../../../styling/theme/useTheme'
import { View } from '../../../styling/View'
import type { ControlSymbolProps } from './control-symbol-types'
import { SystemSymbol } from './system-symbol.native'
import { markControlSymbol, useControlSymbolSize } from './use-control-symbol-size'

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

export const CloseMark = /* @__PURE__ */ markControlSymbol(function CloseMark(
  props: Omit<ControlSymbolProps, 'name'>
) {
  const { color = 'color' } = props
  const size = useControlSymbolSize(props)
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
})

export const ControlSymbol = /* @__PURE__ */ markControlSymbol(function ControlSymbol(
  props: ControlSymbolProps
) {
  const size = useControlSymbolSize(props)
  // Strip SF Symbol alignment insets so the ink follows the scaled frame.
  return <ControlGlyph {...props} size={size} fitToFrame={isIos} />
})

function ControlGlyph({
  name,
  size,
  color = 'color',
  fitToFrame,
}: ControlSymbolProps & { size: number; fitToFrame?: boolean }) {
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
