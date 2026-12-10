'use client'

import { useTheme } from '@thestralui/web'
import type { ControlSymbolProps } from './controlSymbolTypes'
import { DrawnControlSymbol } from './DrawnControlSymbol'
import { SystemSymbol } from './SystemSymbol.native'

export { SystemSymbol }
export type { SymbolEffect, SystemSymbolProps } from './systemSymbolTypes'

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

export function ControlSymbol({ name, size = 16, color = 'color' }: ControlSymbolProps) {
  const theme = useTheme()
  const ink = typeof color === 'string' ? (theme[color]?.val ?? color) : color
  return (
    <SystemSymbol name={symbols[name]} size={size} color={ink} testID={'symbol-' + name}>
      <DrawnControlSymbol name={name} size={size} color={color} />
    </SystemSymbol>
  )
}
