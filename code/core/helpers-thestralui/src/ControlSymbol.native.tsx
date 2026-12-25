'use client'

import { isAndroid, useTheme } from '@thestralui/web'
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

// A skin reserves an exact square for its decorative mark. Android skins
// use their own geometry, while iOS fits the SF Symbol to that square.
export function SkinSymbol(props: ControlSymbolProps) {
  return isAndroid ? (
    <DrawnControlSymbol {...props} />
  ) : (
    <ControlGlyph {...props} fitToFrame />
  )
}

export function ControlSymbol(props: ControlSymbolProps) {
  return <ControlGlyph {...props} />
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
