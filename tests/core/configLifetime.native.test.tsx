import { act, renderHook } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import {
  createThestralUI as setup,
  useMedia,
  configureMedia,
  setupMatchMedia,
} from 'thestralui/styling'
import { createThestralUI } from '../../packages/thestralui/src/setup/createThestralUI'
import { setAuthoredThemeScheme } from '@thestralui/ui/styling/theme/themes'
import { getMedia, mediaQueryConfig } from '@thestralui/ui/styling/media/mediaState'

// This suite exercises the config reader with a custom media driver.
setup({ tokens: {} })

test('a token-only app can start without a themes table', () => {
  const config = createThestralUI({ tokens: { size: { small: 5 } } })
  expect(config.themes).toEqual({})
  expect(config.tokensParsed.size.small.val).toBe(5)
})
test('an independent configuration does not inherit deleted settings or themes', () => {
  createThestralUI({
    settings: { fastSchemeChange: true },
    themes: { brand: { color: 'red' } },
    media: { narrow: { maxWidth: 500 } },
  })
  const config = createThestralUI({ tokens: {} })
  expect(config.settings).toEqual({})
  expect(config.themes).toEqual({})
  expect(config.media).toEqual({})
})
test('identical raw palettes still expand their own scheme and base variables', () => {
  const colors = { color: 'red' }
  const config = createThestralUI({
    themes: { light: colors, dark: colors, dark_sky: colors },
    variables: { paper: { light: 'white', dark: 'black' } },
  })
  expect(config.themes.light.paper.val).toBe('white')
  expect(config.themes.dark.paper.val).toBe('black')
  expect(config.themes.dark_sky.paper.val).toBe('black')
})
test('a custom named palette uses its authored appearance for config aliases', () => {
  const config = createThestralUI({
    themes: { night: setAuthoredThemeScheme({ color: 'red' }, 'dark') },
    variables: { paper: { light: 'white', dark: 'black' } },
  })
  expect(config.themes.night.paper.val).toBe('black')
})
test('replacing media disposes removed listeners and all query data', () => {
  const removeListener = vi.fn()
  setupMatchMedia(() => ({
    matches: false,
    match: () => false,
    addListener: () => {},
    removeListener,
  }))
  const config = createThestralUI({ themes: {}, media: { narrow: { maxWidth: 500 } } })
  configureMedia({ ...config, media: {} })
  expect(removeListener).toHaveBeenCalledOnce()
  expect(getMedia()).not.toHaveProperty('narrow')
  expect(mediaQueryConfig).not.toHaveProperty('narrow')
})
test('mounted readers see added breakpoints even if the original values never change', () => {
  const config = createThestralUI({ themes: {}, media: {} })
  const tree = renderHook(() => ({ ...useMedia() }))
  act(() => configureMedia({ ...config, media: { narrow: { maxWidth: 500 } } }))
  expect(tree.result.current).toEqual({ narrow: false })
})
