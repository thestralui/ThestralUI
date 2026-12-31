process.env.THESTRALUI_TARGET = 'web'

import { describe, expect, expectTypeOf, test } from 'vitest'
import type {
  resolveTransition,
  TransitionPropInput,
} from '@thestralui/ui/styling/motion/index'
import { getTransitionResolver } from '@thestralui/ui/runtime/transitionResolver'
import { setConfig } from '@thestralui/ui/styling/config'
import { createAnimations } from 'thestralui/animations/css'
import {
  createThestralUI,
  type AnimationDriver,
  type TransitionProp,
} from 'thestralui/styling'
import config from '@thestralui/test-config'

describe('transition type inference', () => {
  test('the public transition input matches the resolver and accepts web props', () => {
    expectTypeOf<TransitionPropInput>().toEqualTypeOf<
      Parameters<typeof resolveTransition>[0]
    >()
    expectTypeOf<TransitionProp>().toExtend<TransitionPropInput>()
    expectTypeOf<{ duration: boolean }>().not.toExtend<TransitionPropInput>()
    expectTypeOf<number>().not.toExtend<TransitionPropInput>()
  })

  test('InferThestralUIConfig extracts animation keys from AnimationDriver', () => {
    const defaults = config.getDefaultThestralUIConfig()
    const base = createThestralUI(defaults)
    // The parsed type allows a driver map too. Only a single driver's own
    // animation table carries the preset names.
    type Presets<T> = T extends { useAnimations: unknown; animations: infer A }
      ? keyof A
      : never
    type DefaultNames = keyof typeof defaults.animations.animations
    expectTypeOf<Presets<typeof base.animations>>().toEqualTypeOf<DefaultNames>()

    // A duration is valid directly. To exercise it as a named preset as well,
    // register it on a real driver alongside the stock bouncy and lazy keys.
    expectTypeOf<'100ms'>().toExtend<TransitionProp>()
    const tamaConf = createThestralUI({
      ...defaults,
      animations: createAnimations({
        ...defaults.animations.animations,
        '100ms': { duration: 100, bounce: 0 },
      }),
    })
    type AnimationNames = Presets<typeof tamaConf.animations>
    expectTypeOf<AnimationNames>().toEqualTypeOf<DefaultNames | '100ms'>()
    type TestBouncy = 'bouncy' extends AnimationNames ? true : false
    type TestLazy = 'lazy' extends AnimationNames ? true : false
    type Test100ms = '100ms' extends AnimationNames ? true : false

    // Verify the types are 'true' (animation keys are properly inferred)
    expectTypeOf<TestBouncy>().toEqualTypeOf<true>()
    expectTypeOf<TestLazy>().toEqualTypeOf<true>()
    expectTypeOf<Test100ms>().toEqualTypeOf<true>()

    // This should be false - 'invalidKey' is not in the animation config
    type TestInvalid = 'invalidKey' extends AnimationNames ? true : false
    expectTypeOf<TestInvalid>().toEqualTypeOf<false>()
  })

  test('ExtractAnimationConfig properly extracts config from AnimationDriver', () => {
    // Test the type extraction directly
    type TestDriver = AnimationDriver<{
      fast: { type: 'spring' }
      slow: { type: 'timing' }
    }>

    // The driver's animations property should have our keys
    type Keys = keyof TestDriver['animations']

    type HasFast = 'fast' extends Keys ? true : false
    type HasSlow = 'slow' extends Keys ? true : false

    expectTypeOf<HasFast>().toEqualTypeOf<true>()
    expectTypeOf<HasSlow>().toEqualTypeOf<true>()
  })
})

test('transition resolution follows the revision and the selected driver', () => {
  const animations = { quick: { duration: 90, bounce: 0 } }
  const current = createThestralUI({
    ...config.getDefaultThestralUIConfig(),
    animations: createAnimations(animations),
  })
  const resolve = getTransitionResolver()!.resolve
  const first = resolve('quick', { animations })
  expect(resolve('quick', { animations })).toBe(first)
  expect(
    resolve('quick', { animations: { quick: { duration: 2000, bounce: 0 } } })
  ).not.toBe(first)
  setConfig(current)
  expect(resolve('quick', { animations })).not.toBe(first)
})
