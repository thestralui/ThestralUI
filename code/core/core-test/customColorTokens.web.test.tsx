import type { RuntimeGlobals } from '../web/src/config'
import { describe, expect, test, beforeEach } from 'vitest'
import { createThestralUI } from '@thestralui/core'

describe('custom color tokens', () => {
  beforeEach(() => {
    // Clear any global ThestralUI configuration between tests
    if ((globalThis as RuntimeGlobals).__thestraluiConfig) {
      delete (globalThis as RuntimeGlobals).__thestraluiConfig
    }
  })
  test('automatically merges custom color tokens into themes', () => {
    const customColors = {
      customRed: '#ff0000',
      customBlue: '#0000ff',
      customGreen: '#00ff00',
    }

    const config = {
      tokens: {
        color: customColors,
        space: { 4: 10 },
        size: { 4: 10 },
        radius: { 4: 10 },
        zIndex: { 4: 10 },
      },
      themes: {
        light: {
          background: '#fff',
          color: '#000',
        },
        dark: {
          background: '#000',
          color: '#fff',
        },
      },
    }

    const thestralui = createThestralUI(config)

    // Check that custom colors are available in tokensParsed with correct structure
    expect(thestralui.tokensParsed.color['customRed']).toBeDefined()
    expect(thestralui.tokensParsed.color['customRed']).toMatchObject({
      isVar: true,
      key: 'customRed',
      name: 'c-color-customRed',
      val: '#ff0000',
      variable: 'var(--c-color-customRed)',
    })

    expect(thestralui.tokensParsed.color['customBlue']).toMatchObject({
      isVar: true,
      key: 'customBlue',
      name: 'c-color-customBlue',
      val: '#0000ff',
      variable: 'var(--c-color-customBlue)',
    })

    expect(thestralui.tokensParsed.color['customGreen']).toMatchObject({
      isVar: true,
      key: 'customGreen',
      name: 'c-color-customGreen',
      val: '#00ff00',
      variable: 'var(--c-color-customGreen)',
    })

    // Theme values normalize equivalent CSS colors to deterministic bytes, while
    // tokensParsed above preserves the caller's original token serialization.
    const lightTheme = thestralui.themeConfig.themes.light
    const darkTheme = thestralui.themeConfig.themes.dark

    expect(lightTheme.customRed).toBeDefined()
    expect(lightTheme.customRed.val).toBe('#ff0000')
    expect(lightTheme.customBlue.val).toBe('#0000ff')
    expect(lightTheme.customGreen.val).toBe('#00ff00')

    expect(darkTheme.customRed).toBeDefined()
    expect(darkTheme.customRed.val).toBe('#ff0000')
    expect(darkTheme.customBlue.val).toBe('#0000ff')
    expect(darkTheme.customGreen.val).toBe('#00ff00')
  })

  test('works with nested theme structures', () => {
    const customColors = {
      customAccent: '#ff00ff',
    }

    const config = {
      tokens: {
        color: customColors,
        space: { 4: 10 },
        size: { 4: 10 },
        radius: { 4: 10 },
        zIndex: { 4: 10 },
      },
      themes: {
        light: {
          background: '#fff',
        },
        dark: {
          background: '#000',
        },
        light_blue: {
          background: '#e0f2ff',
        },
        dark_blue: {
          background: '#001122',
        },
      },
    }

    const thestralui = createThestralUI(config)

    // Check token structure
    expect(thestralui.tokensParsed.color['customAccent']).toMatchObject({
      isVar: true,
      key: 'customAccent',
      name: 'c-color-customAccent',
      val: '#ff00ff',
      variable: 'var(--c-color-customAccent)',
    })

    // All themes should have the custom color
    expect(thestralui.themeConfig.themes.light.customAccent.val).toBe('#ff00ff')
    expect(thestralui.themeConfig.themes.dark.customAccent.val).toBe('#ff00ff')
    expect(thestralui.themeConfig.themes.light_blue.customAccent.val).toBe('#ff00ff')
    expect(thestralui.themeConfig.themes.dark_blue.customAccent.val).toBe('#ff00ff')
  })
})
