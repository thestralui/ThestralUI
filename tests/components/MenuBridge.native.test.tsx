import './configure'
import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { isValidElement, type ReactNode } from 'react'
import { Image, View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import type { ExpoMenuViewProps } from '../../packages/thestralui/src/setup/native/expoUIMenuAdapter'
vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
})
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
function menu(type: 'Menu' | 'ContextMenu' = 'Menu') {
  const host = vi.fn((_props: ExpoMenuViewProps) => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: host }))
  const { Menu } = createNativeMenu(type)
  async function render(
    content: ReactNode,
    trigger: Record<string, unknown> = {},
    child = <View />,
    preview?: ReactNode
  ) {
    await act(async () => {
      tree = create(
        <Menu>
          <Menu.Trigger {...trigger}>{child}</Menu.Trigger>
          {preview}
          <Menu.Content>{content}</Menu.Content>
        </Menu>
      )
    })
    return host.mock.lastCall![0]
  }
  return { Menu, render }
}
test('Expo composes trigger and child touch handlers', async () => {
  const { Menu, render } = menu()
  const outer = vi.fn(),
    inner = vi.fn()
  const { children } = await render(
    <Menu.Item key="a">A</Menu.Item>,
    { onTouchStart: outer },
    <View onTouchStart={inner} />
  )
  if (!isValidElement<{ onTouchStart: () => void }>(children)) throw Error('no trigger')
  children.props.onTouchStart()
  expect(inner).toHaveBeenCalledOnce()
  expect(outer).toHaveBeenCalledOnce()
})
test('the Expo trigger receives its accessible name and hint', async () => {
  const { Menu, render } = menu()
  const { children } = await render(<Menu.Item key="a">A</Menu.Item>, {
    'aria-label': 'Actions',
    accessibilityHint: 'Edit this document',
  })
  if (!isValidElement(children)) throw Error('no trigger')
  expect(children.props).toMatchObject({
    'aria-label': 'Actions',
    accessibilityHint: 'Edit this document',
  })
})
test('a menu image resolves src or the first supplied image candidate', async () => {
  const { Menu, render } = menu()
  const { actions } = await render(
    <>
      <Menu.Item key="a">
        <Menu.ItemImage source={undefined} {...{ src: 'file:///a.png' }} />
      </Menu.Item>
      <Menu.Item key="b">
        <Menu.ItemImage
          source={[{ uri: 'file:///b.png' }, { uri: 'file:///b@2x.png' }]}
        />
      </Menu.Item>
    </>
  )
  expect(actions.map((a) => a.image)).toEqual([
    { uri: 'file:///a.png' },
    { uri: 'file:///b.png' },
  ])
})
test('ContextMenu renders the requested React Native preview in the SwiftUI preview slot', async () => {
  const { Menu, render } = menu('ContextMenu')
  const { createExpoUIMenuView } =
    await import('../../packages/thestralui/src/setup/native/expoUIMenuView')
  const props = await render(
    <Menu.Item key="a">A</Menu.Item>,
    {},
    <View />,
    <Menu.Preview>
      <View testID="preview" />
    </Menu.Preview>
  )
  const box = ({ children }: { children?: ReactNode }) => <>{children}</>
  const Preview = ({ children }: { children?: ReactNode }) => <>{children}</>
  const Bridge = createExpoUIMenuView({
    swiftUI: {
      Host: box,
      RNHostView: box,
      Button: box,
      Menu: box,
      Section: box,
      Toggle: box,
      ContextMenu: Object.assign(box, { Trigger: box, Items: box, Preview }),
    },
    modifiers: { disabled: (v) => v },
  })
  await act(async () => tree.update(<Bridge {...props} />))
  expect(tree.root.findByType(Preview).findByType(View).props.testID).toBe('preview')
})
test('the native wrapper receives the width and flex of its trigger', async () => {
  const { Menu, render } = menu()
  const props = await render(<Menu.Item key="a">A</Menu.Item>, {
    width: 180,
    style: { flexGrow: 2 },
  })
  const { platformMenuView } =
    await import('../../packages/thestralui/src/setup/native/platformMenuView.native')
  const PlatformMenu = platformMenuView(() => null)
  await act(async () => tree.update(<PlatformMenu {...props} />))
  const frame = tree.root.findAll(
    (n) => typeof n.type === 'string' && n.props.onLayout
  )[0]
  expect(Object.assign({}, ...[frame.props.style].flat(Infinity))).toMatchObject({
    width: 180,
    flexGrow: 2,
  })
})
test('SwiftUI menu buttons host a configured local image alongside the title', async () => {
  const { createExpoUIMenuView } =
    await import('../../packages/thestralui/src/setup/native/expoUIMenuView')
  const box = ({ children }: { children?: ReactNode }) => <>{children}</>
  const image = vi.fn(() => null)
  const swiftUI = {
    Host: box,
    RNHostView: box,
    Button: box,
    Menu: box,
    Section: box,
    Toggle: box,
    ContextMenu: Object.assign(box, { Trigger: box, Items: box }),
    Image: image,
    Text: box,
    Label: ({ icon }: { icon: ReactNode }) => <>{icon}</>,
  }
  const Bridge = createExpoUIMenuView({ swiftUI, modifiers: { disabled: (v) => v } })
  await act(async () => {
    tree = create(
      <Bridge
        actions={[{ id: 'local', title: 'Local', image: { uri: 'file:///icon.png' } }]}
      />
    )
  })
  expect(tree.root.findByType(image).props.uiImage).toBe('file:///icon.png')
})
test('bundled menu artwork reaches the SwiftUI label from either source prop', async () => {
  const { Menu, render } = menu()
  const { actions } = await render(
    <>
      <Menu.Item key="src">
        <Menu.ItemImage source={undefined} {...{ src: 4 }} />
      </Menu.Item>
      <Menu.Item key="source">
        <Menu.ItemImage source={7} />
      </Menu.Item>
    </>
  )
  const { createExpoUIMenuView } =
    await import('../../packages/thestralui/src/setup/native/expoUIMenuView')
  const box = ({ children }: { children?: ReactNode }) => <>{children}</>
  const icon = vi.fn(() => null)
  const previous = Object.getOwnPropertyDescriptor(Image, 'resolveAssetSource')
  Object.defineProperty(Image, 'resolveAssetSource', {
    configurable: true,
    value: (id: number) => ({ uri: `file:///assets/${id}.png` }),
  })
  try {
    const Bridge = createExpoUIMenuView({
      swiftUI: {
        Host: box,
        RNHostView: box,
        Button: box,
        Menu: box,
        Section: box,
        Toggle: box,
        ContextMenu: Object.assign(box, { Trigger: box, Items: box }),
        Image: icon,
        Label: ({ icon }: { icon: ReactNode }) => <>{icon}</>,
      },
      modifiers: { disabled: (v) => v },
    })
    await act(async () => tree.update(<Bridge actions={actions} />))
    expect(tree.root.findAllByType(icon).map((node) => node.props.uiImage)).toEqual([
      'file:///assets/4.png',
      'file:///assets/7.png',
    ])
  } finally {
    if (previous) Object.defineProperty(Image, 'resolveAssetSource', previous)
    else Reflect.deleteProperty(Image, 'resolveAssetSource')
  }
})

test('a symbol retains authored weight, scale and hierarchical color', async () => {
  const { Menu, render } = menu()
  const symbol = {
    name: 'star',
    weight: 'bold',
    scale: 'large',
    hierarchicalColor: '#123456',
  } as const
  const { actions } = await render(
    <Menu.Item key="star">
      <Menu.ItemIcon ios={symbol} />
    </Menu.Item>
  )
  expect(actions[0]).toMatchObject({ image: 'star', symbol })
})
