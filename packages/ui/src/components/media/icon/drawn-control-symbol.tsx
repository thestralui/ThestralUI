'use client'

import { isAndroid, isWeb as runtimeIsWeb } from '../../../runtime/environment'
import { View } from '../../../styling/View'

import type { ControlSymbolProps } from './control-symbol-types'
import { markControlSymbol, useControlSymbolSize } from './use-control-symbol-size'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

// Glyph proportions are relative to the em square, independent of the spacing scale.
const chevron = {
  side: 0.47,
  // After rotation the tip extends by side / √2, but the open end only
  // extends by stroke / √2. Center the ink without moving the slot.
  offset: (side: number, stroke: number) => (side - stroke) / (2 * Math.SQRT2),
} as const
const ellipsis = { gap: 1 / 8, dot: 1.8 } as const
const angles = { right: '-45deg', down: '45deg', left: '135deg', up: '-135deg' } as const

export const CloseMark = /* @__PURE__ */ markControlSymbol(function CloseMark(
  props: Omit<ControlSymbolProps, 'name'>
) {
  return <DrawnControlSymbol {...props} name="close" />
})

/** Decorative, scalable geometry for control skins that run without an icon font or SVG module. */
export const DrawnControlSymbol = /* @__PURE__ */ markControlSymbol(
  function DrawnControlSymbol(props: ControlSymbolProps) {
    const { name, color = 'color' } = props
    const size = useControlSymbolSize(props)
    const length = (value: number) =>
      isWeb && props.size === undefined ? (`${value / 16}rem` as const) : value
    const stroke = Math.max(1, size / 9)
    const side = size * chevron.side
    const offset = chevron.offset(side, stroke)
    const dotSize = stroke * ellipsis.dot
    const line = {
      position: 'absolute',
      width: length(size * 0.78),
      height: length(stroke),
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
        <View flexDirection="row" gap={length(size * ellipsis.gap)}>
          {[0, 1, 2].map((dot) => (
            <View
              key={dot}
              width={length(dotSize)}
              height={length(dotSize)}
              borderRadius={length(size)}
              backgroundColor={color}
            />
          ))}
        </View>
      ) : (
        <View
          width={length(name === 'check' ? size * 0.33 : side)}
          height={length(name === 'check' ? size * 0.66 : side)}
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
          borderRightWidth={length(stroke)}
          borderBottomWidth={length(stroke)}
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
        width={length(size)}
        height={length(size)}
        flexShrink={0}
        pointerEvents="none"
        alignItems="center"
        justifyContent="center"
      >
        {frame}
      </View>
    )
  }
)
