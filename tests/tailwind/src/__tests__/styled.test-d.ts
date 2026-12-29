import { describe, expectTypeOf, test } from 'vitest'

import { Text, View, styled } from 'thestralui/tailwind'
import type { TailwindTextProps, TailwindViewProps } from 'thestralui/tailwind'

type HasKey<T, K> = K extends keyof T ? true : false

// Infer T from the surrounding call, independently of the valid sample.
function checkInferred<T>(sample: NoInfer<T>, check: (value: T) => void): T {
  check(sample)
  return sample
}

describe('the tailwind style surface is className only', () => {
  test('className is the styling prop', () => {
    expectTypeOf<HasKey<TailwindViewProps, 'className'>>().toEqualTypeOf<true>()
    expectTypeOf<HasKey<TailwindTextProps, 'className'>>().toEqualTypeOf<true>()
  })

  test('thestralui inline style props are absent', () => {
    expectTypeOf<HasKey<TailwindViewProps, 'padding'>>().toEqualTypeOf<false>()
    expectTypeOf<HasKey<TailwindViewProps, 'backgroundColor'>>().toEqualTypeOf<false>()
    expectTypeOf<HasKey<TailwindViewProps, 'bg'>>().toEqualTypeOf<false>()
    expectTypeOf<HasKey<TailwindTextProps, 'fontSize'>>().toEqualTypeOf<false>()
  })

  test('ordinary behavior props remain', () => {
    expectTypeOf<HasKey<TailwindViewProps, 'children'>>().toEqualTypeOf<true>()
    expectTypeOf<HasKey<TailwindViewProps, 'id'>>().toEqualTypeOf<true>()
    expectTypeOf<HasKey<TailwindViewProps, 'onPress'>>().toEqualTypeOf<true>()
    expectTypeOf<HasKey<TailwindViewProps, 'style'>>().toEqualTypeOf<true>()
    expectTypeOf<HasKey<TailwindViewProps, 'aria-label'>>().toEqualTypeOf<true>()
  })
})

describe('components accept and reject the right props', () => {
  test('className, behavior props, and refs type', () => {
    View({ className: 'p-4', id: 'account', onPress: () => {} })
    Text({ className: 'text-lg', children: 'hi' })
  })

  test('thestralui style props are rejected', () => {
    expectTypeOf<Parameters<typeof View>[0]>().not.toHaveProperty('padding')
    expectTypeOf<Parameters<typeof View>[0]>().not.toHaveProperty('bg')
  })
})

describe('class-first styled()', () => {
  const Frame = styled(View, 'bg-surface p-4', {
    displayName: 'Frame',
    variants: {
      tone: {
        warn: 'bg-yellow-500',
        danger: 'bg-red-500',
      },
      big: {
        true: 'p-8',
        false: 'p-2',
      },
    },
  })

  test('variant props are inferred finitely', () => {
    Frame({ tone: 'danger', className: 'rounded-lg' })
    Frame({ big: true })
    expectTypeOf<'quiet'>().not.toExtend<Parameters<typeof Frame>[0]['tone']>()
  })

  test('a styled component still rejects thestralui style props', () => {
    expectTypeOf<Parameters<typeof Frame>[0]>().not.toHaveProperty('padding')
  })

  test('variant values must be class strings', () => {
    styled(View, 'p-4', {
      variants: {
        tone: {
          warn: checkInferred('bg-red-500', (style) => {
            expectTypeOf<'bg-red-500'>().toExtend<typeof style>()
            expectTypeOf<{ backgroundColor: 'red' }>().not.toExtend<typeof style>()
          }),
        },
      },
    })
  })

  test('a child styled component inherits its parent variants', () => {
    const Child = styled(Frame, 'rounded-lg', {
      variants: {
        flat: { true: 'shadow-none' },
      },
    })
    Child({ tone: 'warn', flat: true, className: 'p-2' })
    expectTypeOf<Parameters<typeof Child>[0]>().not.toHaveProperty('padding')
  })

  test('the object-only overload works without a base class', () => {
    const Plain = styled(View, {
      variants: {
        tone: { warn: 'bg-yellow-500' },
      },
    })
    Plain({ tone: 'warn' })
  })
})
