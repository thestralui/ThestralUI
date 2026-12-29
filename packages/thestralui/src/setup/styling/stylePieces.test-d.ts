import { describe, expectTypeOf, test } from 'vitest'
import type { StyleProp as NativeStyleProp, ViewStyle } from 'react-native'

import { style } from '@thestralui/ui/styling/style'
import type { GetProps, StylePiece } from '@thestralui/ui/styling/types/types'
import { View } from '@thestralui/ui/styling/View'

describe('style() pieces', () => {
  test('accepts native readonly style arrays and void values', () => {
    expectTypeOf<NativeStyleProp<ViewStyle>>().toMatchTypeOf<
      GetProps<typeof View>['style']
    >()
  })

  test('returns a StylePiece accepted by the style prop', () => {
    const piece = style({
      backgroundColor: 'red-10',
      padding: 4,
      opacity: '1 sm:0.5',
    })

    expectTypeOf(piece).toEqualTypeOf<StylePiece>()
    expectTypeOf(piece).toMatchTypeOf<NonNullable<GetProps<typeof View>['style']>>()
    const props: GetProps<typeof View> = { style: [piece, false, null] }
    expectTypeOf(props.style).toEqualTypeOf<GetProps<typeof View>['style']>()
  })

  test('checks style keys and values at the definition', () => {
    type Definition = Parameters<typeof style>[0]
    expectTypeOf<Definition>().not.toHaveProperty('notAStyle')
    expectTypeOf<() => 1>().not.toExtend<Definition['opacity']>()
  })
})
