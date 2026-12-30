import { animationPresets } from '@thestralui/ui/styling/motion/index'
import { animationsReanimated } from 'thestralui/animations/reanimated'
import { defaultConfig as v5Config } from 'thestralui/presets/v5'
import { defaultConfig as v5SubtleConfig } from 'thestralui/presets/v5-subtle'
import { defaultConfig } from 'thestralui/presets/v6'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { renderHook } from '@testing-library/react'
import { expect, test } from 'vitest'

test('v6 selects the native Reanimated driver with the shared motion presets', () => {
  expect(defaultConfig.animations === animationsReanimated).toBe(true)
  expect(defaultConfig.animations.animations).toEqual(animationPresets)
})

test('v5 and v5-subtle select the native Reanimated driver', () => {
  expect(v5Config.animations === animationsReanimated).toBe(true)
  expect(v5SubtleConfig.animations === animationsReanimated).toBe(true)
})

test('the fallback config uses a Reanimated shared value and its original presets', () => {
  const { animations } = getDefaultThestralUIConfig('native')
  const { result } = renderHook(() => animations.useAnimatedNumber(37))
  expect(result.current.getInstance()).toHaveProperty('value', 37)
  expect(animations.animations).toEqual({
    ...animationPresets,
    tooltip: { duration: 250, bounce: 0.1 },
    select: { duration: 150, bounce: 0 },
  })
})
