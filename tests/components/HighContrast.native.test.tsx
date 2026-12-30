import { expect, test } from 'vitest'
import { act } from 'react-test-renderer'
import { a11y, loadGlass, mockGlassPlatform } from './glassNativeFixture'
import { checkThemeContrast } from './highContrastFixture'

test('UIKit owns increased contrast without adding a border or a second tint', async () => {
  mockGlassPlatform('ios')
  const { tree, find, style, tintLayers } = await loadGlass(
    { GlassView: 'GlassView' },
    'dark'
  )
  const [effect] = find('GlassView')
  for (const high of [false, true]) {
    await act(async () => a11y.contrastEvents.get(a11y.contrastEvent)?.(high))
    expect(effect.props.tintColor).toBe('rgba(246,246,246,0.8)')
    expect(style(effect).borderTopWidth).toBeUndefined()
    expect(tintLayers(effect)).toHaveLength(0)
  }
  await act(async () => tree.unmount())
})

test('initial contrast selects authored hairlines, text and nested disabled colours', () =>
  checkThemeContrast(a11y.contrastEvent))

test('a contrast override confined to a nested dark theme activates under a light root', () =>
  checkThemeContrast(a11y.contrastEvent, true))
