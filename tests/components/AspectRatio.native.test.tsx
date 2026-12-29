import { AspectRatio } from '@thestralui/private-ui/aspect-ratio'
import { defaultConfig } from 'thestralui/presets/v6'
import { supportsDynamicColorIOS } from 'thestralui/styling'
import { createThestralUI, Theme, ThestralUIProvider, View } from 'thestralui/styling'
import type { ReactNode } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI({
  ...defaultConfig,
  themes: {
    light: { background: '#eeeeee' },
    dark: { background: '#111111' },
    dark_blue: { background: '#122244' },
  },
})

let tree: TestRenderer.ReactTestRenderer

async function render(children: ReactNode, theme: 'dark' | 'light' = 'light') {
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme={theme}>
        {children}
      </ThestralUIProvider>
    )
  })
}

function host(id: string) {
  return tree.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === id
  )
}

function style(id: string) {
  return Object.assign({}, ...[host(id).props.style].flat(Infinity))
}

afterEach(async () => {
  await act(async () => tree?.unmount())
})

test('passes the ratio, token width and accessibility props to the native view', async () => {
  await render(
    <AspectRatio
      testID="frame"
      size="4"
      ratio={16 / 9}
      accessible
      accessibilityLabel="Preview"
      accessibilityHint="Landscape"
    >
      <View testID="content" />
    </AspectRatio>
  )
  expect(style('frame').alignSelf).toBeUndefined()
  expect(style('frame')).toMatchObject({
    aspectRatio: 16 / 9,
    width: config.tokensParsed.size['4'].val,
    backgroundColor: supportsDynamicColorIOS
      ? { dynamic: { light: '#eeeeee', dark: '#111111' } }
      : '#eeeeee',
  })
  expect(style('frame').height).toBeUndefined()
  expect(host('frame').props).toMatchObject({
    accessible: true,
    accessibilityLabel: 'Preview',
    accessibilityHint: 'Landscape',
  })
  expect(host('frame').findAllByProps({ testID: 'content' })).toContain(host('content'))
})

test('uses square geometry for missing and invalid ratios', async () => {
  const ratios = [undefined, 0, -1, NaN, Infinity]
  await render(
    ratios.map((ratio, index) => (
      <AspectRatio key={index} testID={String(index)} ratio={ratio} />
    ))
  )
  for (const index of ratios.keys()) {
    expect(style(String(index)).aspectRatio).toBe(1)
    expect(host(String(index)).props.accessible).not.toBe(true)
    expect(host(String(index)).props.role).toBeUndefined()
  }
})

test('resolves the surface in a dark theme and its nested theme', async () => {
  await render(
    <>
      <AspectRatio testID="main" />
      <Theme name="blue">
        <AspectRatio testID="nested" />
      </Theme>
    </>,
    'dark'
  )
  expect(style('main').backgroundColor).toBe('#111111')
  expect(style('nested').backgroundColor).toBe('#122244')
})
