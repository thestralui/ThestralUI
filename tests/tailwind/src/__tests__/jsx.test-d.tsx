import { useRef, type ComponentProps, type ElementType, type JSX } from 'react'
import { describe, expectTypeOf, test } from 'vitest'

import { Text, View, styled } from 'thestralui/tailwind'
import type { TailwindViewElement } from 'thestralui/tailwind'

type JSXProps<C extends ElementType> = JSX.LibraryManagedAttributes<C, ComponentProps<C>>

/**
 * The `styled.test-d.ts` cases check props by calling components as functions, which
 * skips JSX-specific checking and never exercises `ref`. These are the same contract
 * written the way applications write it.
 */
describe('tailwind components in JSX', () => {
  test('className, children, behavior props and refs type', () => {
    const ref = useRef<TailwindViewElement>(null)

    return (
      <View ref={ref} className="p-4 grid-cols-3" id="account" onPress={() => {}}>
        <Text className="text-lg" aria-label="greeting">
          hi
        </Text>
      </View>
    )
  })

  test('thestralui inline style props are rejected in JSX', () => {
    expectTypeOf<JSXProps<typeof View>>().not.toHaveProperty('padding')
  })

  test('inline state and media clauses are rejected in JSX', () => {
    expectTypeOf<{ backgroundColor: 'hover:red' }>().not.toExtend<JSXProps<typeof View>>()
    expectTypeOf<{ padding: 'sm:4px' }>().not.toExtend<JSXProps<typeof View>>()
  })

  test('a class-first styled component keeps finite variant props in JSX', () => {
    const Frame = styled(View, 'p-4', {
      variants: {
        tone: { warn: 'bg-yellow-500', danger: 'bg-red-500' },
      },
    })

    expectTypeOf<'quiet'>().not.toExtend<JSXProps<typeof Frame>['tone']>()
    return <Frame tone="danger" className="rounded-lg" />
  })
})
