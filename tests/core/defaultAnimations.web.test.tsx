import { animationPresets } from '@thestralui/ui/styling/motion/index'
import { animationsCSS } from 'thestralui/animations/css'
import { defaultConfig as v5Config } from 'thestralui/presets/v5'
import { defaultConfig as v5SubtleConfig } from 'thestralui/presets/v5-subtle'
import { defaultConfig } from 'thestralui/presets/v6'
import configDefault, { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { expect, test } from 'vitest'

test('v6 selects the CSS driver with the shared motion presets', () => {
  expect(defaultConfig.animations === animationsCSS).toBe(true)
  expect(defaultConfig.animations.animations).toEqual(animationPresets)
})

test('v5 and v5-subtle select the CSS driver', () => {
  expect(v5Config.animations === animationsCSS).toBe(true)
  expect(v5SubtleConfig.animations === animationsCSS).toBe(true)
})

test('the fallback config selects CSS with its original presets', () => {
  expect(configDefault.getDefaultThestralUIConfig).toBe(getDefaultThestralUIConfig)
  const { animations } = getDefaultThestralUIConfig('web')
  expect(animations.outputStyle).toBe('css')
  expect(animations.animations).toEqual({
    ...animationPresets,
    tooltip: { duration: 250, bounce: 0.1 },
    select: { duration: 150, bounce: 0 },
  })
})
