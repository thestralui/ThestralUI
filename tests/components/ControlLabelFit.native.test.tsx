import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Button, Tabs } from 'thestralui'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test } from 'vitest'
import { isNativeHost } from './nativeRendererHost'

let tree: ReactTestRenderer
const config = createThestralUI(defaultConfig)

async function mount(children: React.ReactNode) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        {children}
      </ThestralUIProvider>
    )
  })
  return tree.root
}

afterEach(async () => {
  await act(async () => tree?.unmount())
})

const style = (node: { props: { style?: unknown } }) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))

test('the active theme supplies both the selected tab surface and its title', async () => {
  const root = await mount(
    <Tabs defaultValue="save">
      <Tabs.List>
        <Tabs.Tab value="save" activeTheme="brand" testID="choice">
          Save
        </Tabs.Tab>
        <Tabs.Tab value="details" testID="other">
          Details
        </Tabs.Tab>
      </Tabs.List>
    </Tabs>
  )
  const choice = (id: string) =>
    root.find((node) => isNativeHost(node, 'View') && node.props.testID === id)
  const selected = choice('choice')
  const idle = choice('other')
  const label = (node: typeof selected) => node.find((item) => isNativeHost(item, 'Text'))
  expect(style(selected).backgroundColor).toBeDefined()
  expect(style(selected).backgroundColor).not.toEqual(style(idle).backgroundColor)
  expect(style(label(selected)).color).not.toEqual(style(selected).backgroundColor)
  expect(style(label(selected)).color).not.toEqual(style(label(idle)).color)
})

test('an explicit tab theme also applies while the tab is inactive', async () => {
  const root = await mount(
    <Tabs defaultValue="save">
      <Tabs.List>
        <Tabs.Tab value="save" testID="base">
          Save
        </Tabs.Tab>
        <Tabs.Tab value="details" testID="themed" theme="brand">
          Details
        </Tabs.Tab>
      </Tabs.List>
    </Tabs>
  )
  const background = (id: string) =>
    style(root.find((node) => isNativeHost(node, 'View') && node.props.testID === id))
      .backgroundColor
  expect(background('themed')).toBeDefined()
  expect(background('themed')).not.toEqual(background('base'))
})

test.each([
  ['Save', 'uppercase'],
  ['टीम के सभी सदस्यों के लिए सूचनाओं की सेटिंग में किए गए बदलाव सहेजें', 'none'],
  ['احفظ التغييرات التي أجريتها على إعدادات الإشعارات لجميع أعضاء الفريق', 'none'],
] as const)(
  'a lone button title uses the full content box for %s',
  async (title, transform) => {
    const root = await mount(<Button textTransform={transform}>{title}</Button>)
    const text = root.find((node) => isNativeHost(node, 'Text'))
    expect(style(text)).toMatchObject({
      flexGrow: 1,
      flexShrink: 1,
      textAlign: 'center',
      textTransform: transform,
    })
    expect(text.props.numberOfLines).toBeUndefined()
  }
)
