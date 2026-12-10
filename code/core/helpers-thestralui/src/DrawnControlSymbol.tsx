'use client'

import { isWeb, View } from '@thestralui/web'

import type { ControlSymbolProps } from './controlSymbolTypes'
// Ratios in the scalable three-dot glyph are relative to its em square.
const ellipsis = { gap: 1 / 8, dot: 1.8 } as const
const angles = { right: '-45deg', down: '45deg', left: '135deg', up: '-135deg' } as const

/** Decorative, scalable geometry for control skins that run without an icon font or SVG module. */
export function DrawnControlSymbol({
  name,
  size = 16,
  color = 'color',
}: ControlSymbolProps) {
  const stroke = Math.max(1, size / 9)
  const line = {
    position: 'absolute',
    width: size * 0.78,
    height: stroke,
    backgroundColor: color,
  } as const
  const frame =
    name === 'close' || name === 'plus' || name === 'minus' ? (
      <>
        <View {...line} rotate={name === 'close' ? '45deg' : '0deg'} />
        {name !== 'minus' && (
          <View {...line} rotate={name === 'close' ? '-45deg' : '90deg'} />
        )}
      </>
    ) : name === 'more' ? (
      <View flexDirection="row" gap={size * ellipsis.gap}>
        {[0, 1, 2].map((dot) => (
          <View
            key={dot}
            width={stroke * ellipsis.dot}
            height={stroke * ellipsis.dot}
            borderRadius={size}
            backgroundColor={color}
          />
        ))}
      </View>
    ) : (
      <View
        width={size * (name === 'check' ? 0.33 : 0.47)}
        height={size * (name === 'check' ? 0.66 : 0.47)}
        borderColor={color}
        borderRightWidth={stroke}
        borderBottomWidth={stroke}
        rotate={name === 'check' ? '45deg' : angles[name]}
      />
    )
  return (
    <View
      {...(isWeb
        ? ({
            display: 'inline-flex',
            verticalAlign: 'middle',
            'aria-hidden': true,
          } as const)
        : ({
            accessible: false,
            accessibilityElementsHidden: true,
            importantForAccessibility: 'no-hide-descendants',
          } as const))}
      testID={'symbol-' + name}
      width={size}
      height={size}
      flexShrink={0}
      pointerEvents="none"
      alignItems="center"
      justifyContent="center"
    >
      {frame}
    </View>
  )
}
