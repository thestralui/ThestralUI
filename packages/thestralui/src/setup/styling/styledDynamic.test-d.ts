import { describe, expectTypeOf, test } from 'vitest'

import type {
  FlatStyleValue,
  GetProps,
  StyledDynamicEnv,
  VariantDefinitionFromProps,
  VariantDefinitions,
} from '@thestralui/ui/styling/types/types'
import { styled } from '@thestralui/ui/styling/styled'
import { View } from '@thestralui/ui/styling/View'

type Cond<T> = FlatStyleValue<T> | undefined

describe('styled.dynamic', () => {
  test('an explicit variant value constrains dynamic declarations', () => {
    type Size = VariantDefinitionFromProps<{ width: number }, 'compact' | 'large'>['size']
    expectTypeOf(styled.dynamic<'compact'>()).toExtend<Size>()
    expectTypeOf(
      styled.dynamic<'compact' | 'large'>(() => ({ width: 1 }))
    ).toExtend<Size>()
    expectTypeOf(styled.dynamic<'unrelated'>()).not.toExtend<Size>()
    expectTypeOf(styled.dynamic<number>(() => ({ width: 1 }))).not.toExtend<Size>()
  })

  test('function form: value type flows to the prop and the callback', () => {
    const Sized = styled(View, {
      variants: {
        size: styled.dynamic<'big' | 'small'>((value, env) => {
          expectTypeOf(value).toEqualTypeOf<'big' | 'small'>()
          expectTypeOf(env).toEqualTypeOf<StyledDynamicEnv>()
          return { width: value === 'big' ? 200 : 50 }
        }),
      },
    })

    type Props = GetProps<typeof Sized>
    expectTypeOf<Props['size']>().toEqualTypeOf<Cond<'big' | 'small'>>()
  })

  test('bare form: declares a typed consumed prop', () => {
    const Toned = styled(View, {
      variants: {
        tone: styled.dynamic<'neutral' | 'critical'>(),
      },
    })

    type Props = GetProps<typeof Toned>
    expectTypeOf<Props['tone']>().toEqualTypeOf<Cond<'neutral' | 'critical'>>()
  })

  test('dynamic props work in defaultVariants', () => {
    styled(View, {
      variants: {
        tone: styled.dynamic<'neutral' | 'critical'>(),
      },
      defaultVariants: {
        tone: 'neutral',
      },
    })

    const variants = { tone: styled.dynamic<'neutral' | 'critical'>() }
    type Options = NonNullable<
      Parameters<typeof styled<typeof View, {}, typeof variants>>[1]
    >
    type Defaults = NonNullable<Options['defaultVariants']>
    expectTypeOf<'loud'>().not.toExtend<Defaults['tone']>()
  })

  test('legacy resolver keys are exact and unbranded functions are rejected', () => {
    const Exact = styled(View, {
      variants: {
        size: {
          Size: { width: 100 },
        },
      },
    })

    type ExactProps = GetProps<typeof Exact>
    expectTypeOf<ExactProps['size']>().toEqualTypeOf<Cond<'Size'>>()

    type Resolver = (value: number) => { width: number }
    expectTypeOf<Resolver>().not.toExtend<VariantDefinitions<typeof View, {}>['size']>()
  })
})

describe('.resolve', () => {
  test('receives the complete props including variants, returns styles', () => {
    const Thing = styled(View, {
      variants: {
        big: {
          true: { width: 100 },
        },
        tone: styled.dynamic<'neutral' | 'critical'>(),
      },
    }).resolve((props, env) => {
      expectTypeOf(props.tone).toEqualTypeOf<Cond<'neutral' | 'critical'>>()
      expectTypeOf(props.big).toEqualTypeOf<Cond<boolean>>()
      expectTypeOf(env).toEqualTypeOf<StyledDynamicEnv>()
      return {
        backgroundColor: props.tone === 'critical' ? 'red' : undefined,
      }
    })

    type Props = GetProps<typeof Thing>
    expectTypeOf<Props['tone']>().toEqualTypeOf<Cond<'neutral' | 'critical'>>()

    // the resolved component still accepts styled() extension
    const Extended = styled(Thing, { opacity: 0.5 })
    type ExtendedProps = GetProps<typeof Extended>
    expectTypeOf<ExtendedProps['tone']>().toEqualTypeOf<Cond<'neutral' | 'critical'>>()
  })
})
