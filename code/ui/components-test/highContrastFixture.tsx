import { expect } from 'vitest'
import { a11y, loadGlass } from './glassNativeFixture'
import { defaultConfig } from '@thestralui/config/v6'
import { ThestralUIProvider, createThestralUI, Theme, View, Text } from '@thestralui/core'
import Renderer, { act } from 'react-test-renderer'
import { Button } from 'thestralui'

export async function checkContrast(host: 'GlassView' | 'BlurView', event: string) {
  const initial = Promise.withResolvers<boolean>()
  a11y.contrastInitial = initial.promise
  const { tree, find, style, tintLayers } = await loadGlass(
    {
      [host]: host,
      ...(event === 'highTextContrastChanged'
        ? { BlurTargetView: 'BlurTargetView' }
        : {}),
    },
    'dark'
  )
  const [outer, inner] = find(host)
  const overlay = () => style(tintLayers(outer)[0]).backgroundColor
  const original = overlay()
  try {
    expect(original).toBe('rgba(246,246,246,0.8)')
    await act(async () => a11y.contrastEvents.get(event)?.(true))
    expect(overlay()).toBe('rgba(246,246,246,0.9)')
    expect(style(outer)).toMatchObject({ borderTopWidth: 1, borderTopColor: '#fff' })
    expect(style(tintLayers(inner)[0]).backgroundColor).toBe(
      event === 'highTextContrastChanged'
        ? 'rgba(0,0,0,0.8392156862745098)'
        : 'rgba(255,255,255,0.8)'
    )
    await act(async () => initial.resolve(false))
    expect(overlay()).toBe('rgba(246,246,246,0.9)')
    await act(async () => a11y.contrastEvents.get(event)?.(false))
    expect(overlay()).toBe(original)
    expect(style(outer).borderTopWidth).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
}

export async function checkThemeContrast(event: string, nestedOnly = false) {
  const config = createThestralUI({
    ...defaultConfig,
    themes: {
      light: { ...defaultConfig.themes.light, rule: '#999', muted: '#777' },
      light_level2: defaultConfig.themes.light_level2,
      brand: { rule: '#888' },
      dark: { ...defaultConfig.themes.dark, rule: '#888', muted: '#aaa' },
      dark_level2: defaultConfig.themes.dark_level2,
    },
    highContrastThemes: nestedOnly
      ? { dark_level2: { 'border-color-disabled': '#def' }, brand: { rule: '#456' } }
      : {
          ...defaultConfig.highContrastThemes,
          light: {
            ...defaultConfig.highContrastThemes?.light,
            rule: 'muted',
            muted: '#333',
          },
        },
  })
  a11y.contrastInitial = Promise.resolve(true)
  let tree!: import('react-test-renderer').ReactTestRenderer
  await act(async () => {
    tree = Renderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View testID="rule" borderWidth={1} borderColor="rule" />
        <Text testID="muted" color="muted">
          Secondary
        </Text>
        <Theme name="brand">
          <View testID="brand-rule" borderColor="rule" borderWidth={1} />
        </Theme>
        <Theme name="dark">
          <Button variant="outlined" disabled testID="button">
            <Button.Text color="placeholder-color" testID="label">
              Closed
            </Button.Text>
          </Button>
        </Theme>
      </ThestralUIProvider>
    )
  })
  const style = (id: string) =>
    Object.assign(
      {},
      ...[
        tree.root.find(
          (node) => typeof node.type === 'string' && node.props.testID === id
        ).props.style,
      ].flat(Infinity)
    )
  const color = (id: string, key: string, scheme: 'light' | 'dark') => {
    const value = style(id)[key]
    return value?.dynamic?.[scheme] ?? value
  }
  try {
    expect(color('rule', 'borderTopColor', 'light')).toBe(nestedOnly ? '#999' : '#333')
    expect(color('muted', 'color', 'light')).toBe(nestedOnly ? '#777' : '#333')
    expect(color('brand-rule', 'borderTopColor', 'light')).toBe(
      nestedOnly ? '#456' : '#888'
    )
    const fg = config.themes.dark_level2.color.val
    expect(color('button', 'borderTopColor', 'dark')).toBe(nestedOnly ? '#def' : fg)
    expect(color('label', 'color', 'dark')).toBe(
      nestedOnly ? config.themes.dark_level2['placeholder-color'].val : fg
    )
    await act(async () => a11y.contrastEvents.get(event)?.(false))
    expect(color('rule', 'borderTopColor', 'light')).toBe('#999')
    expect(color('muted', 'color', 'light')).toBe('#777')
    expect(color('button', 'borderTopColor', 'dark')).toBe(
      config.themes.dark_level2['border-color-disabled'].val
    )
    expect(color('label', 'color', 'dark')).toBe(
      config.themes.dark_level2['placeholder-color'].val
    )
  } finally {
    await act(async () => tree.unmount())
  }
}
