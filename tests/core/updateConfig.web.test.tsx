process.env.THESTRALUI_TARGET = 'web'

import { afterEach, describe, expect, test } from 'vitest'

import config from '@thestralui/test-config'
import { createThestralUI, getConfig, updateConfig } from 'thestralui/styling'

const pollutionKey = '__thestraluiPolluted'

describe('updateConfig', () => {
  afterEach(() => {
    delete (Object.prototype as { [pollutionKey]?: unknown })[pollutionKey]
  })

  test('ignores inherited config keys', () => {
    createThestralUI(config.getDefaultThestralUIConfig())

    updateConfig('__proto__', { [pollutionKey]: true })

    expect(Object.prototype).not.toHaveProperty(pollutionKey)
    expect({}).not.toHaveProperty(pollutionKey)
  })

  test('updates own config keys', () => {
    createThestralUI(config.getDefaultThestralUIConfig())

    const conf = getConfig()
    const originalTheme = conf.themes.light

    updateConfig('themes', { __updateConfigTest: originalTheme })

    expect(getConfig().themes.__updateConfigTest).toBe(originalTheme)
    delete getConfig().themes.__updateConfigTest
  })
})
