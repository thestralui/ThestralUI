/**
 * variants hold styles and aria/data attributes. styled() infers the variants literal, and
 * inference never flags an extra key, so without StyleOnlyVariants a theme or
 * handler set inside a variant type-checked and was then dropped at runtime.
 *
 * Run with: bun run test:web
 */

import { expectTypeOf, test } from 'vitest'
import { createStyledHOC } from '@thestralui/ui/styling/createStyledHOC'
import type { VariantDefinitions } from '@thestralui/ui/styling/types/types'
import { styled } from '@thestralui/ui/styling/styled'
import { View } from '@thestralui/ui/styling/View'

// Use the inferred literal as the variant argument to exercise styled's
// exact-key check, including invalid keys beside valid style properties.
type ForView<V> =
  V extends VariantDefinitions<typeof View, {}>
    ? NonNullable<Parameters<typeof styled<typeof View, {}, V>>[1]>['variants']
    : never

test('a variant value rejects keys that are not styles', () => {
  type Theme = { accent: { true: { theme: 'red'; backgroundColor: 'red' } } }
  type Handler = { pressable: { true: { onPress: () => void; backgroundColor: 'red' } } }
  type Unknown = { junk: { true: { notAStyle: 1 } } }
  expectTypeOf<Theme>().not.toExtend<ForView<Theme>>()
  expectTypeOf<Handler>().not.toExtend<ForView<Handler>>()
  expectTypeOf<Unknown>().not.toExtend<ForView<Unknown>>()
})

test('neither attributes nor a styled HOC allow theme in a variant', () => {
  const Wrapped = createStyledHOC(View, () => null)
  type ForWrapped<V extends VariantDefinitions<typeof Wrapped, {}>> = NonNullable<
    Parameters<typeof styled<typeof Wrapped, {}, V>>[1]
  >['variants']
  type Plain = {
    accent: { true: { 'aria-label': 'accent'; 'data-accent': 'on'; width: 10 } }
  }
  type WithTheme = { accent: { true: { theme: 'red'; width: 10 } } }
  type WithAttributes = Plain & WithTheme
  expectTypeOf<Plain>().toExtend<ForView<Plain>>()
  expectTypeOf<WithAttributes>().not.toExtend<ForView<WithAttributes>>()
  expectTypeOf<Plain>().toExtend<ForWrapped<Plain>>()
  expectTypeOf<WithTheme>().not.toExtend<ForWrapped<WithTheme>>()
})

test('a variant value accepts styles, attributes, own variants, and parent variants', () => {
  const Parent = styled(View, {
    variants: {
      tone: { strong: { backgroundColor: 'red' } },
    } as const,
  })
  styled(Parent, {
    variants: {
      size: { large: { width: 20, opacity: '1 hover:0.5' } },
      big: { true: { size: 'large', tone: 'strong', pointerEvents: 'none' } },
      vertical: {
        true: { 'aria-orientation': 'vertical', 'data-orientation': 'vertical' },
      },
    } as const,
  })
  styled(View, {
    variants: {
      scale: styled.dynamic((value: number) => ({ width: value })),
    } as const,
  })
})

test('an input variant accepts the input color styles', () => {
  const Field = styled(View, { render: 'input' }, { isInput: true } as const)
  styled(Field, {
    variants: {
      muted: { true: { placeholderTextColor: 'red', selectionColor: 'red' } },
    } as const,
  })
  type InputOnly = { muted: { true: { placeholderTextColor: 'red' } } }
  expectTypeOf<InputOnly>().not.toExtend<ForView<InputOnly>>()
})
