import { expect, test } from 'vitest'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, getConfig } from 'thestralui/styling'
import { getConfigRevisionState } from '@thestralui/ui/styling/grammarConfig'
import { createConfiguredValueResolver } from '@thestralui/ui/styling/configuredValue'
import type { GetStyleState } from '@thestralui/ui/styling/types/types'

const base = getDefaultThestralUIConfig('native')
createThestralUI({
  ...base,
  tokens: {
    ...base.tokens,
    color: { ...base.tokens.color, ink: '#334455' },
    boxShadow: { ink: '0px 0px 5px red' },
  },
  themes: { ...base.themes, light: { ...base.themes.light, ink: '#ff0000' } },
})
const conf = getConfig()
const resolve = createConfiguredValueResolver(getConfigRevisionState(conf))
const state = {
  conf,
  theme: conf.themes.light,
  flatThemeName: 'light',
  styleProps: { resolveValues: 'value' },
} as GetStyleState
test('shadow presets cannot replace a qualified color inside a shadow recipe', () => {
  expect(resolve(state, 'boxShadow', '0px 1px 3px color.ink', true)).toBe(
    '0px 1px 3px #334455'
  )
})
test('explicit gradient colors beat colliding theme variables', () => {
  expect(
    resolve(state, 'backgroundImage', 'linear-gradient(color.ink, #ffffff)', true)
  ).toBe('linear-gradient(#334455, #ffffff)')
})
