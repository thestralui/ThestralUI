import { Activity, createElement } from 'react'
import Renderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import './glassNativeFixture'
import { ThestralUIProvider, Theme, createThestralUI } from 'thestralui/styling'
import { defaultConfig } from 'thestralui/presets/v6'
import { Glass } from 'thestralui/glass'
import { SizableText } from 'thestralui'

vi.mock('../../packages/thestralui/dist/esm/setup/glass/nativeModules.native.js', () => ({
  loadGlassModules: () => ({
    GlassContainer: (props: Record<string, unknown>) =>
      createElement('GlassContainer', props),
    GlassView: (props: Record<string, unknown>) => createElement('GlassView', props),
  }),
}))

test('a mounted header restores its text, tint and material scheme when its route is revealed', async () => {
  const palettes = {
    dark: { ink: '#f6f6f6', soft: '#c3c2c4', header: 'rgba(34,33,38,0.8)' },
    light: { ink: '#141315', soft: '#3f3d44', header: 'rgba(250,249,252,0.82)' },
  }
  const config = createThestralUI({
    ...defaultConfig,
    themes: {
      dark: { ...defaultConfig.themes.dark, ...palettes.dark },
      light: { ...defaultConfig.themes.light, ...palettes.light },
    },
  })
  type Scheme = keyof typeof palettes
  const header = (scheme: Scheme) => (
    <Glass tint="header" materialAppearance={scheme}>
      <SizableText color="ink">Location</SizableText>
      <SizableText color="soft">City</SizableText>
    </Glass>
  )
  const root = (scheme: Scheme, hidden = false) => (
    <ThestralUIProvider config={config} defaultTheme={scheme}>
      <Theme name={scheme}>
        <Activity mode={hidden ? 'hidden' : 'visible'}>{header(scheme)}</Activity>
      </Theme>
    </ThestralUIProvider>
  )
  let tree!: Renderer.ReactTestRenderer
  await act(async () => {
    tree = Renderer.create(root('dark'))
  })
  const material = tree.root.find((node) => String(node.type) === 'GlassView')
  const labels = tree.root.findAll((node) => String(node.type) === 'Text')
  const paint = (node: Renderer.ReactTestInstance, key: string) => {
    const value = Object.assign({}, ...[node.props.style].flat(Infinity))[key]
    return value?.dynamic?.light ?? value
  }
  const check = (scheme: Scheme) => {
    expect({
      scheme: material.props.colorScheme,
      labels: labels.map((node) => paint(node, 'color')),
      tint: material.props.tintColor,
    }).toEqual({
      scheme,
      labels: [palettes[scheme].ink, palettes[scheme].soft],
      tint: palettes[scheme].header,
    })
  }
  try {
    check('dark')
    await act(async () => tree.update(root('dark', true)))
    await act(async () => tree.update(root('light', true)))
    await act(async () => tree.update(root('light')))
    check('light')
    await act(async () => tree.update(root('dark')))
    check('dark')
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Liquid Glass keeps authored tints when UIKit gives its content the opposite appearance', async () => {
  const appearance = vi
    .spyOn(require('react-native').Appearance, 'getColorScheme')
    .mockReturnValue('dark')
  const fills = {
    dark: {
      trackFill: 'rgba(37,36,38,0.78)',
      selectedFill: '#2f2e32',
      idleFill: 'transparent',
    },
    light: {
      trackFill: 'rgba(255,255,255,0.78)',
      selectedFill: '#e6e4eb',
      idleFill: 'transparent',
    },
  }
  const config = createThestralUI({
    ...defaultConfig,
    themes: {
      dark: { ...defaultConfig.themes.dark, ...fills.dark },
      light: { ...defaultConfig.themes.light, ...fills.light },
    },
  })
  const root = (scheme: 'dark' | 'light') => (
    <ThestralUIProvider config={config} defaultTheme={scheme}>
      <Glass.Group>
        <Glass tint="trackFill" />
        <Glass interactive onPress={() => {}} tint="selectedFill">
          <SizableText>Home</SizableText>
        </Glass>
        <Glass interactive onPress={() => {}} tint="idleFill">
          <SizableText>Search</SizableText>
        </Glass>
      </Glass.Group>
    </ThestralUIProvider>
  )
  let tree!: Renderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = Renderer.create(root('dark'))
    })
    const paint = () =>
      tree.root
        .findAll((node) => String(node.type) === 'GlassView')
        .map((effect) => {
          const tint = effect.props.tintColor
          // The surrounding content can acquire the opposite appearance in UIKit.
          const localTrait = effect.props.colorScheme === 'dark' ? 'light' : 'dark'
          return tint.dynamic?.[localTrait] ?? tint
        })
    expect(paint()).toEqual(Object.values(fills.dark))
    await act(async () => tree.update(root('light')))
    expect(paint()).toEqual(Object.values(fills.light))
  } finally {
    await act(async () => tree?.unmount())
    appearance.mockRestore()
  }
})
