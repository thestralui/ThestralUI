import './configure'
import { getRuntime } from '@thestralui/ui/runtime/runtime'
import { getNativeCapabilities } from 'thestralui/styling'
import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'

const material = getNativeCapabilities().modules.ThestralMaterialControls
const previous = material.commandMenus
beforeEach(() => {
  material.commandMenus = true
  vi.stubGlobal(Symbol.for('thestralui.runtime'), {
    ...getRuntime(),
    systemUi: undefined,
  })
})
afterEach(() => {
  material.commandMenus = previous
  vi.unstubAllGlobals()
})

async function contextMenu(
  name = 'expo-ui',
  action: 'press' | 'longPress' = 'longPress'
) {
  const MenuView = vi.fn(() => null)
  registerNativeMenuAdapter({ ...createExpoUIMenuAdapter({ MenuView }), name })
  const { Menu } = createNativeMenu('ContextMenu')
  const select = vi.fn()
  const check = vi.fn()
  const change = vi.fn()
  let tree!: ReactTestRenderer
  onTestFinished(async () => {
    await act(async () => tree.unmount())
  })
  await act(async () => {
    tree = create(
      <Menu onOpenChange={change} dir="rtl">
        <Menu.Trigger action={action}>
          <View testID="station" />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="details" onSelect={select}>
            <Menu.ItemTitle>Details</Menu.ItemTitle>
            <Menu.ItemIcon ios={{ name: 'info.circle' }} />
          </Menu.Item>
          <Menu.CheckboxItem key="pinned" checked onCheckedChange={check}>
            <Menu.ItemTitle>Pinned</Menu.ItemTitle>
          </Menu.CheckboxItem>
          <Menu.Item key="hidden" hidden onSelect={select}>
            <Menu.ItemTitle>Hidden</Menu.ItemTitle>
          </Menu.Item>
          <Menu.Sub key="more">
            <Menu.SubTrigger key="more-trigger">
              <Menu.ItemTitle>More</Menu.ItemTitle>
            </Menu.SubTrigger>
            <Menu.SubContent>
              <Menu.Item key="remove" disabled destructive onSelect={select}>
                <Menu.ItemTitle>Remove</Menu.ItemTitle>
              </Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Content>
      </Menu>
    )
  })
  return {
    MenuView,
    change,
    select,
    check,
    host: () => tree.root.findByType('MaterialInteractionView' as never).props,
  }
}

test('a missing ExpoUI peer leaves long press and selection with Android', async () => {
  const { MenuView, host, select, check, change } = await contextMenu()
  expect(MenuView).not.toHaveBeenCalled()
  expect(host()).toMatchObject({ mode: 'context', style: { direction: 'rtl' } })
  expect(JSON.parse(host().menuItems)).toMatchObject([
    { id: 'details', title: 'Details', systemImage: 'info.circle' },
    { id: 'pinned', title: 'Pinned', state: 'on' },
    {
      id: 'more',
      type: 'submenu',
      title: 'More',
      items: [{ id: 'remove', disabled: true, destructive: true }],
    },
  ])
  const pick = (id: string) => host().onMenuAction({ nativeEvent: { id } })
  await act(async () => host().onMenuDisplay())
  await act(async () => {
    for (const id of ['hidden', 'more', 'remove', 'missing']) pick(id)
  })
  expect(select).not.toHaveBeenCalled()
  await act(async () => pick('pinned'))
  expect(check).toHaveBeenCalledExactlyOnceWith(false)
  expect(change.mock.calls).toEqual([[true], [false]])
  await act(async () => host().onMenuDisplay())
  await act(async () => pick('details'))
  expect(select).toHaveBeenCalledOnce()
})

test('a press trigger still requests and dismisses a command popup', async () => {
  const { host, change } = await contextMenu('expo-ui', 'press')
  expect(host()).toMatchObject({ mode: 'command', menuOpen: false })
  await act(async () => host().onMenuRequest())
  expect(host().menuOpen).toBe(true)
  await act(async () => host().onMenuDismiss())
  expect(host().menuOpen).toBe(false)
  expect(change.mock.calls).toEqual([[true], [false]])
})

test('custom adapters retain their own context menu', async () => {
  const { MenuView } = await contextMenu('custom')
  expect(MenuView).toHaveBeenCalledOnce()
})

test('the Zeego trigger inherits logical layout direction for the system START edge', async () => {
  const Root = vi.fn(({ children }) => children)
  const adapter = createExpoUIMenuAdapter({ MenuView: () => null })
  registerNativeMenuAdapter({
    ...adapter,
    name: 'zeego',
    Menu: { ...adapter.Menu, Root },
  })
  const { Menu } = createNativeMenu('Menu')
  const menu = (dir: 'rtl' | 'ltr') => (
    <Menu dir={dir}>
      <Menu.Trigger>
        <View />
      </Menu.Trigger>
    </Menu>
  )
  let tree!: ReactTestRenderer
  onTestFinished(async () => {
    await act(async () => tree.unmount())
  })
  await act(async () => {
    tree = create(menu('rtl'))
  })
  expect(tree.root.findByType(Root).props.style.direction).toBe('rtl')
  await act(async () => tree.update(menu('ltr')))
  expect(tree.root.findByType(Root).props.style.direction).toBe('ltr')
})
