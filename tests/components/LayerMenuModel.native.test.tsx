import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, styled, ThestralUIProvider } from 'thestralui/styling'
import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { Menu as DrawnMenu } from '@thestralui/ui/components/overlays/menu/index'
import { PortalProvider } from 'thestralui/unstyled'
import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import type { ExpoMenuViewProps } from '../../packages/thestralui/src/setup/native/expoUIMenuAdapter'
import { platformMenuView } from '../../packages/thestralui/src/setup/native/platformMenuView.native'

vi.mock('../../packages/thestralui/src/setup/native/nativeControlView', () => ({
  nativeControlView: () => 'InteractionMenuView',
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
  vi.clearAllMocks()
})

function menu() {
  const Host = vi.fn((_props: ExpoMenuViewProps) => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: Host }))
  const { Menu } = createNativeMenu('Menu')
  const render = async (children: ReactNode) => {
    const scene = (
      <ThestralUIProvider config={config}>
        <Menu>{children}</Menu>
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(scene)
    })
    return Host.mock.lastCall?.[0]
  }
  return { Menu, render }
}

test('Expo preserves the visible trigger while content is conditional', async () => {
  const { Menu, render } = menu()
  await render(
    <Menu.Trigger>
      <View testID="trigger" />
    </Menu.Trigger>
  )
  expect(tree.root.findByType(View).props.testID).toBe('trigger')
})
test('fragments around menu parts and items remain transparent', async () => {
  const { Menu, render } = menu()
  const props = await render(
    <>
      <Menu.Trigger>
        <View />
      </Menu.Trigger>
      <Menu.Content>
        <>
          <Menu.Item key="one" textValue="One">
            One
          </Menu.Item>
        </>
      </Menu.Content>
    </>
  )
  expect(props?.actions.map((a) => a.title)).toEqual(['One'])
})
test('the native event identifies the right command even with sibling-local keys', async () => {
  const { Menu, render } = menu()
  const calls: string[] = []
  const props = await render([
    <Menu.Trigger key="trigger">
      <View />
    </Menu.Trigger>,
    <Menu.Content key="panel">
      {['A', 'B'].map((group) => (
        <Menu.Group key={group}>
          <Menu.Item key="save" textValue={group} onSelect={() => calls.push(group)}>
            Save
          </Menu.Item>
        </Menu.Group>
      ))}
    </Menu.Content>,
  ])
  for (const group of props!.actions)
    props!.onPressAction!({ nativeEvent: { event: group.subactions![0].id } })
  expect(calls).toEqual(['A', 'B'])
})
test('an Expo onSelect handler can call preventDefault', async () => {
  const { Menu, render } = menu()
  const selected = vi.fn()
  const props = await render([
    <Menu.Trigger key="trigger">
      <View />
    </Menu.Trigger>,
    <Menu.Content key="panel">
      <Menu.Item
        key="save"
        textValue="Save"
        onSelect={(event) => {
          event!.preventDefault()
          selected(event!.defaultPrevented)
        }}
      >
        Save
      </Menu.Item>
    </Menu.Content>,
  ])
  props!.onPressAction!({ nativeEvent: { event: 'save' } })
  expect(selected).toHaveBeenCalledExactlyOnceWith(true)
})
test('a drawn menu selection can cancel dismissal', async () => {
  const changed = vi.fn()
  const selected = vi.fn((event: Event) => event.preventDefault())
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <DrawnMenu native={false} open onOpenChange={changed}>
            <DrawnMenu.Trigger>
              <View />
            </DrawnMenu.Trigger>
            <DrawnMenu.Content>
              <DrawnMenu.Item key="save" testID="save" onSelect={selected}>
                Save
              </DrawnMenu.Item>
            </DrawnMenu.Content>
          </DrawnMenu>
        </PortalProvider>
      </ThestralUIProvider>,
      { createNodeMock: () => ({ measure() {}, measureInWindow() {} }) }
    )
  })
  const item = tree.root
    .findAll((n) => n.props.testID === 'save' && n.props.onPress)
    .at(-1)!
  await act(async () => item.props.onPress({}))
  expect(selected).toHaveBeenCalledOnce()
  expect(changed).not.toHaveBeenCalled()
})
test('styled parts and stateful command components retain their native semantics', async () => {
  const { Menu, render } = menu()
  const Content = styled(Menu.Content, { displayName: 'ProjectActions' })
  const Title = styled(Menu.ItemTitle, { displayName: 'ProjectTitle' })
  const changed = vi.fn()
  function Commands({ textValue }: { textValue: string }) {
    const [allowed] = useState(true)
    return (
      <Menu.CheckboxItem
        key="public"
        checked
        onCheckedChange={(v) => allowed && changed(v)}
      >
        <Title>{textValue}</Title>
      </Menu.CheckboxItem>
    )
  }
  const props = await render([
    <Menu.Trigger key="trigger">
      <View />
    </Menu.Trigger>,
    <Content key="panel">
      <Commands textValue="Public" />
    </Content>,
  ])
  expect(props?.actions).toMatchObject([{ title: 'Public', state: 'on' }])
  props!.onPressAction!({ nativeEvent: { event: props!.actions[0].id } })
  expect(changed).toHaveBeenCalledExactlyOnceWith(false)
})
test('uncontrolled iOS menus with visibility observers report each edge through the command host', async () => {
  const Expo = vi.fn(() => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: platformMenuView(Expo) }))
  const { Menu } = createNativeMenu('Menu')
  const change = vi.fn()
  await act(async () => {
    tree = create(
      <Menu onOpenChange={change}>
        <Menu.Trigger>
          <View />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="go" textValue="Go">
            Go
          </Menu.Item>
        </Menu.Content>
      </Menu>
    )
  })
  const host = () => tree.root.findByProps({ mode: 'command' }).props
  await act(async () => host().onMenuRequest())
  await act(async () => host().onMenuDismiss())
  expect(change.mock.calls).toEqual([[true], [false]])
})

test.each([
  ['menu', DrawnMenu],
  ['context menu', ContextMenu],
] as const)(
  'wrapped %s radio choices retain their group, labels and callbacks',
  async (_name, Root) => {
    const Host = vi.fn((_props: ExpoMenuViewProps) => null)
    registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: Host }))
    const choose = vi.fn()
    function Option({ value, title }: { value: string; title: string }) {
      return (
        <Root.RadioItem value={value} key={value}>
          <Root.ItemTitle>{title}</Root.ItemTitle>
        </Root.RadioItem>
      )
    }
    function Choices() {
      return (
        <Root.RadioGroup value="a" onValueChange={choose}>
          <Option value="a" title="First" />
          <Option value="b" title="Second" />
        </Root.RadioGroup>
      )
    }
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Root native open>
            <Root.Trigger>
              <View />
            </Root.Trigger>
            <Root.Content>
              <Choices />
            </Root.Content>
          </Root>
        </ThestralUIProvider>
      )
    })
    const menu = Host.mock.lastCall![0]
    expect(menu.actions).toMatchObject([
      {
        subactions: [
          { title: 'First', state: 'on' },
          { title: 'Second', state: 'off' },
        ],
      },
    ])
    const [first, second] = menu.actions[0].subactions!
    expect(first.id).not.toBe(second.id)
    menu.onPressAction!({ nativeEvent: { event: second.id } })
    expect(choose).toHaveBeenCalledExactlyOnceWith('b')
  }
)
