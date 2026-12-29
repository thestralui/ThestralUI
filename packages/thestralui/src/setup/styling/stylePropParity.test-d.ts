// css property recognition and public types must agree. omitted type keys do
// not produce diagnostics until a caller uses them, so this suite checks every
// canonical key and the additional thestralui style keys under vitest --typecheck.

import { stylePropsAll, stylePropsText, stylePropsView } from '../properties/index'
import type { UnprefixedCSSProperties } from '@thestralui/ui/styling/html/styleTypes'
import { describe, expect, expectTypeOf, test } from 'vitest'
import { generatedCSSKeys } from '../test/generatedCSSKeys'
import { createStyledHOC } from '@thestralui/ui/styling/createStyledHOC'
import { createStyledContext } from '@thestralui/ui/styling/createStyledContext'
import { styled } from '@thestralui/ui/styling/styled'
import { View } from '@thestralui/ui/styling/View'
import type {
  GetFinalProps,
  FlatStyleValue,
  GetProps,
  StackNonStyleProps,
  StackStyleBase,
  ThestralUIComponentPropsBase,
  TextNonStyleProps,
  TextStylePropsBase,
} from '@thestralui/ui/styling/types/types'

type PublicStackProps = GetFinalProps<StackNonStyleProps, StackStyleBase, {}>
type PublicTextProps = GetFinalProps<TextNonStyleProps, TextStylePropsBase, {}>

// keys valid on every host (ExtraStyleProps -> both bases)
const sharedAdditions = [
  'border',
  'borderBlock',
  'borderInline',
  'containerName',
  'outline',
  'overflowWrap',
  'wordWrap',
  'resize',
  'pointerEvents',
] as const

// css text composites also support inheritance on browser views.
const textAdditions = ['textDecoration', 'font', 'textShadow'] as const

describe('grammar-era style keys: runtime tables and public types agree', () => {
  test('every shared addition is in the view and text tables', () => {
    for (const key of sharedAdditions) {
      expect(key in stylePropsView, key).toBe(true)
      expect(key in stylePropsText, key).toBe(true)
    }
  })

  test('every css text addition is also valid for browser inheritance on views', () => {
    for (const key of textAdditions) {
      expect(key in stylePropsText, key).toBe(true)
      expect(key in stylePropsAll, key).toBe(true)
      expect(key in stylePropsView, key).toBe(true)
    }
  })

  test('the public types carry the same keys', () => {
    expectTypeOf<
      Exclude<(typeof sharedAdditions)[number], keyof StackStyleBase>
    >().toEqualTypeOf<never>()
    expectTypeOf<
      Exclude<
        (typeof sharedAdditions)[number] | (typeof textAdditions)[number],
        keyof TextStylePropsBase
      >
    >().toEqualTypeOf<never>()
    expectTypeOf<
      Exclude<keyof UnprefixedCSSProperties, keyof PublicStackProps>
    >().toEqualTypeOf<never>()
    expectTypeOf<
      Exclude<keyof UnprefixedCSSProperties, keyof PublicTextProps>
    >().toEqualTypeOf<never>()
    expectTypeOf<
      Exclude<keyof UnprefixedCSSProperties, keyof typeof stylePropsAll>
    >().toEqualTypeOf<never>()
    expectTypeOf<
      Exclude<(typeof generatedCSSKeys)[number], keyof UnprefixedCSSProperties>
    >().toEqualTypeOf<never>()
  })

  test('the container query prop retains its boolean and named container API', () => {
    expectTypeOf<PublicStackProps['container']>().toEqualTypeOf<
      ThestralUIComponentPropsBase['container']
    >()
    expectTypeOf<PublicTextProps['container']>().toEqualTypeOf<
      ThestralUIComponentPropsBase['container']
    >()
    expectTypeOf<Extract<keyof StackStyleBase, 'container'>>().toEqualTypeOf<never>()
    expectTypeOf<Extract<keyof TextStylePropsBase, 'container'>>().toEqualTypeOf<never>()
  })

  test('an explicit css-named variant owns its public value type', () => {
    type VariantProps = GetFinalProps<
      StackNonStyleProps,
      StackStyleBase,
      { accentColor: boolean }
    >
    const VariantView = styled(View, {
      variants: { accentColor: { true: { opacity: 0.4 } } },
      accentColor: true,
    })
    expectTypeOf<GetProps<typeof VariantView>['accentColor']>().toEqualTypeOf<
      FlatStyleValue<boolean> | undefined
    >()
    expectTypeOf<VariantProps['accentColor']>().toEqualTypeOf<
      FlatStyleValue<boolean> | undefined
    >()
  })

  test('css-named context values retain their type without narrowing inherited styles', () => {
    const Context = createStyledContext({ fillOpacity: false, width: 0 })
    const ContextView = styled(View, { context: Context, fillOpacity: true })
    expectTypeOf<GetProps<typeof ContextView>['fillOpacity']>().toEqualTypeOf<
      FlatStyleValue<boolean> | undefined
    >()
    expectTypeOf<GetProps<typeof ContextView>['width']>().toEqualTypeOf<
      GetProps<typeof View>['width']
    >()
  })

  test('an explicit css-named HOC prop retains its type when restyled', () => {
    const Receiver = createStyledHOC(View, (_props: { fillOpacity?: boolean }) => null)
    const Restyled = styled(Receiver, {})
    expectTypeOf<GetProps<typeof Receiver>['fillOpacity']>().toEqualTypeOf<
      boolean | undefined
    >()
    expectTypeOf<GetProps<typeof Restyled>['fillOpacity']>().toEqualTypeOf<
      boolean | undefined
    >()
  })

  test('an explicit css-named inline prop retains its receiver type', () => {
    const Receiver = styled(
      (_props: { fillOpacity?: boolean }) => null,
      {},
      {
        inlineProps: new Set(['fillOpacity']),
      }
    )
    expectTypeOf<GetProps<typeof Receiver>['fillOpacity']>().toEqualTypeOf<
      boolean | undefined
    >()
  })

  test('generated CSS additions are unprefixed and recognized by every browser host', () => {
    for (const key of generatedCSSKeys) {
      expect(key).not.toMatch(/^(Webkit|Moz|ms)/)
      expect(key in stylePropsAll, key).toBe(true)
      expect(key in stylePropsView, key).toBe(true)
      expect(key in stylePropsText, key).toBe(true)
    }
  })
})
