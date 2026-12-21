import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import type { AnimationDriverWithAnimatedNumbers, TransitionProp } from '@thestralui/core'
import { ThestralUIProvider, createThestralUI } from '@thestralui/web/internal-runtime'
import { render } from '@testing-library/react-native'
import type { ComponentProps } from 'react'
import { expect, expectTypeOf, test } from 'vitest'
import { Text, View } from '../tailwind/src'
import { createMockAnimationDriver } from './mockAnimationDriver'

test('Tailwind hosts pass the declared transition and enter frame to the native driver', () => {
  type Transition = TransitionProp | null | undefined
  expectTypeOf<ComponentProps<typeof View>['transition']>().toEqualTypeOf<Transition>()
  expectTypeOf<ComponentProps<typeof Text>['transition']>().toEqualTypeOf<Transition>()

  const frames: unknown[] = []
  const driver: AnimationDriverWithAnimatedNumbers = createMockAnimationDriver()
  const animate = driver.useAnimations
  driver.useAnimations = (input) => {
    frames.push({ style: input.style, transition: input.styleState?.effectiveTransition })
    return animate(input)
  }
  const config = createThestralUI({
    ...getDefaultThestralUIConfig('native'),
    animations: driver,
  })
  render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View transition="100ms" className="enter:opacity-0" />
    </ThestralUIProvider>
  )
  expect(frames[0]).toMatchObject({ style: { opacity: 0 }, transition: '100ms' })
})
