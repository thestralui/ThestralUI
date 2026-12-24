'use client'

import { isAndroid, isWeb as runtimeIsWeb, View } from '@thestralui/web'

import type { ControlSymbolProps } from './controlSymbolTypes'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

// Glyph proportions are relative to the em square, independent of the spacing scale.
const chevronRatio = 0.47
const dotGapRatio = 1 / 8
const dotStrokeRatio = 1.8
const angles = { right: '-45deg', down: '45deg', left: '135deg', up: '-135deg' } as const

/** Decorative, scalable geometry for control skins that run without an icon font or SVG module. */
export function DrawnControlSymbol({
  name,
  size = 16,
  color = 'color',
}: ControlSymbolProps) {
  const stroke = Math.max(1, size / 9)
  const side = size * chevronRatio
  // After rotation, center the ink of the tip and the open edge.
  const offset = (side - stroke) / (2 * Math.SQRT2)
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
      <View flexDirection="row" gap={size * dotGapRatio}>
        {[0, 1, 2].map((dot) => (
          <View
            key={dot}
            width={stroke * dotStrokeRatio}
            height={stroke * dotStrokeRatio}
            borderRadius={size}
            backgroundColor={color}
          />
        ))}
      </View>
    ) : (
      <View
        width={name === 'check' ? size * 0.33 : side}
        height={name === 'check' ? size * 0.66 : side}
        top={
          isAndroid && (name === 'up' || name === 'down')
            ? name === 'up'
              ? offset
              : -offset
            : undefined
        }
        // Android swaps the stroke edge in an RTL layout. These angles
        // already describe a physical glyph, independent of reading order.
        direction={isAndroid ? 'ltr' : undefined}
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
