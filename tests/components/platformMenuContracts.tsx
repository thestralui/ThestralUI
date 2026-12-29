import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { getNativeCapabilities } from 'thestralui/styling'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { DirectionProvider } from 'thestralui/hooks'
import { useImperativeHandle, useState, type Ref } from 'react'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, onTestFinished, test, vi } from 'vitest'
import type { ExpoMenuViewProps } from '../../packages/thestralui/src/setup/native/expoUIMenuAdapter'
import {
  androidMenuView,
  platformMenuView,
} from '../../packages/thestralui/src/setup/native/platformMenuView.native'

vi.mock('../../packages/thestralui/src/setup/native/nativeControlView', () => ({
  nativeControlView: () => 'InteractionMenuView',
}))

const android = process.env.TEST_NATIVE_PLATFORM === 'android'

test('platform commands keep authored order, symbols and selection on the native host', async () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  if (android) {
    const previous = material.commandMenus
    material.commandMenus = true
    onTestFinished(() => {
      material.commandMenus = previous
    })
  }
  const load = vi.fn(() => ExpoMenu)
  const MenuView = platformMenuView(android ? androidMenuView(load) : ExpoMenu)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
  const { Menu } = createNativeMenu('Menu')
  const changed = vi.fn()
  const checked = vi.fn()
  let tree!: ReactTestRenderer
  onTestFinished(async () => {
    await act(async () => tree?.unmount())
  })
  await act(async () => {
    tree = create(
      <Menu defaultOpen onOpenChange={changed}>
        <Menu.Trigger>
          <View testID="trip" />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="inspect">
            <Menu.ItemIcon ios={{ name: 'info.circle' }} />
            <Menu.ItemTitle>View details</Menu.ItemTitle>
          </Menu.Item>
          <Menu.CheckboxItem key="pinned" checked onCheckedChange={checked}>
            <Menu.ItemTitle>Pinned</Menu.ItemTitle>
          </Menu.CheckboxItem>
          <Menu.Item key="archive" disabled>
            <Menu.ItemTitle>Archive</Menu.ItemTitle>
            <Menu.ItemIcon ios={{ name: 'archivebox' }} />
          </Menu.Item>
          <Menu.Item key="delete" destructive>
            <Menu.ItemTitle>Delete</Menu.ItemTitle>
            <Menu.ItemIcon ios={{ name: 'trash' }} />
          </Menu.Item>
        </Menu.Content>
      </Menu>
    )
  })
  const host = () => tree.root.findByProps({ mode: 'command' }).props
  const wire = host().menuItems
  expect(android ? JSON.parse(wire) : wire).toMatchObject([
    { id: 'inspect', title: 'View details', systemImage: 'info.circle' },
    { id: 'pinned', title: 'Pinned', state: 'on' },
    { id: 'archive', title: 'Archive', systemImage: 'archivebox', disabled: true },
    { id: 'delete', title: 'Delete', systemImage: 'trash', destructive: true },
  ])
  expect(host().menuOpen).toBe(true)
  expect(load).not.toHaveBeenCalled()
  await act(async () => host().onMenuAction({ nativeEvent: { id: 'pinned' } }))
  expect(checked).toHaveBeenCalledExactlyOnceWith(false)
  await act(async () => host().onMenuDismiss())
  expect(host().menuOpen).toBe(false)
  await act(async () => host().onMenuRequest())
  expect(host().menuOpen).toBe(true)
  expect(changed.mock.calls).toEqual([[false], [true]])
})

function ExpoMenu({
  ref,
  onOpenMenu,
  children,
}: ExpoMenuViewProps & { ref?: Ref<{ show(): void }> }) {
  const [shown, setShown] = useState(false)
  useImperativeHandle(ref, () => ({
    show() {
      setShown(true)
      onOpenMenu?.()
    },
  }))
  return <View testID={shown ? 'expanded' : 'collapsed'}>{children}</View>
}

test.each(['Menu', 'ContextMenu'] as const)(
  '%s presents and dismisses the system menu when the controlled value changes',
  async (name) => {
    const MenuView = platformMenuView(ExpoMenu)
    registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
    const { Menu } = createNativeMenu(name)
    const onOpenChange = vi.fn()
    const onSelect = vi.fn()
    const element = (open: boolean) => (
      <DirectionProvider dir="rtl">
        <Menu open={open} onOpenChange={onOpenChange}>
          <Menu.Trigger>
            <View testID="trigger" />
          </Menu.Trigger>
          <Menu.Content>
            <Menu.Item key="details" onSelect={onSelect}>
              <Menu.ItemTitle>Details</Menu.ItemTitle>
            </Menu.Item>
          </Menu.Content>
        </Menu>
      </DirectionProvider>
    )
    let tree!: ReactTestRenderer
    onTestFinished(async () => {
      await act(async () => tree.unmount())
    })
    await act(async () => {
      tree = create(element(false))
    })
    const expanded = () =>
      android
        ? tree.root.findAllByProps({ testID: 'expanded' }).length > 0
        : tree.root.findByProps({ mode: 'command' }).props.menuOpen
    expect(expanded()).toBe(false)
    await act(async () => tree.update(element(true)))
    expect(expanded()).toBe(true)
    expect(onOpenChange).not.toHaveBeenCalled()
    if (!android) {
      const menu = tree.root.findByProps({ mode: 'command' }).props
      expect(menu.menuLongPress).toBe(name === 'ContextMenu')
      expect(menu.menuItems).toMatchObject([{ id: 'details', title: 'Details' }])
      await act(async () => menu.onMenuAction({ nativeEvent: { id: 'details' } }))
      expect(onSelect).toHaveBeenCalledOnce()
    }
    await act(async () => tree.update(element(false)))
    expect(expanded()).toBe(false)
  }
)

test('the native menu measures the slot in the inherited direction and bounds the hosted trigger', async () => {
  const MenuView = platformMenuView(ExpoMenu)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
  const { Menu } = createNativeMenu('Menu')
  let tree!: ReactTestRenderer
  onTestFinished(async () => {
    await act(async () => tree.unmount())
  })
  const scene = (dir: 'ltr' | 'rtl') => (
    <DirectionProvider dir={dir}>
      <Menu>
        <Menu.Trigger>
          <View testID="trigger" />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="details">
            <Menu.ItemTitle>Details</Menu.ItemTitle>
          </Menu.Item>
        </Menu.Content>
      </Menu>
    </DirectionProvider>
  )
  await act(async () => {
    tree = create(scene('ltr'))
  })
  const slot = tree.root.findByType(MenuView).findByType(View)
  expect(slot.props.style.direction).toBe('ltr')
  await act(async () => tree.update(scene('rtl')))
  expect(slot.props.style).toMatchObject({
    direction: 'rtl',
    maxWidth: '100%',
    alignItems: 'flex-start',
  })
  for (const width of [80, 1280, 175]) {
    await act(async () => slot.props.onLayout({ nativeEvent: { layout: { width } } }))
    const trigger = tree.root.findByType(ExpoMenu).props.children
    expect(trigger.props.style).toMatchObject({ direction: 'rtl', maxWidth: width })
    expect(trigger.props.style.width).toBe(android ? width : undefined)
  }
})

test('command menus keep inline sections, mixed and destructive actions and the app palette across updates', async () => {
  const controls = getNativeCapabilities().modules.ThestralMaterialControls
  if (android) {
    const old = controls.commandMenus
    controls.commandMenus = true
    onTestFinished(() => {
      controls.commandMenus = old
    })
  }
  const Host = platformMenuView(ExpoMenu)
  const close = vi.fn()
  const actions: ExpoMenuViewProps['actions'] = [
    {
      id: 'stations',
      title: 'Stops',
      displayInline: true,
      subactions: [
        { id: 'all', title: 'All stops', state: 'mixed' },
        {
          id: 'remove',
          title: 'Remove',
          attributes: { destructive: true, disabled: true },
        },
      ],
    },
  ]
  const render = (colorScheme?: 'light' | 'dark') => (
    <Host open actions={actions} colorScheme={colorScheme} dir="rtl" onCloseMenu={close}>
      <View />
    </Host>
  )
  let tree!: ReactTestRenderer
  onTestFinished(async () => {
    await act(async () => tree.unmount())
  })
  await act(async () => {
    tree = create(render('dark'))
  })
  const host = () => tree.root.findByProps({ mode: 'command' })
  const first = host()
  const update = (appearance?: 'dark' | 'light') =>
    act(async () => tree.update(render(appearance)))
  for (const appearance of ['dark', 'light', undefined] as const) {
    await update(appearance)
    expect(host()).toBe(first)
    expect(first.props.colorScheme).toBe(appearance)
    expect(first.props.menuOpen).toBe(true)
    expect(first.props.style.direction).toBe('rtl')
    const wire = first.props.menuItems
    expect(android ? JSON.parse(wire) : wire).toMatchObject([
      {
        type: 'section',
        title: 'Stops',
        items: [
          { id: 'all', state: 'mixed' },
          { id: 'remove', disabled: true, destructive: true },
        ],
      },
    ])
  }
  expect(close).not.toHaveBeenCalled()
})

test('controlled submenus request navigation and uncontrolled descendants remember back', async () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  const previous = material?.commandMenus
  if (android) material.commandMenus = true
  const MenuView = platformMenuView(ExpoMenu)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
  const { Menu } = createNativeMenu('ContextMenu')
  const outer = vi.fn()
  const inner = vi.fn()
  const select = vi.fn()
  const scene = (open: boolean) => (
    <Menu defaultOpen>
      <Menu.Trigger>
        <View />
      </Menu.Trigger>
      <Menu.Content>
        <Menu.Sub key="more" open={open} onOpenChange={outer}>
          <Menu.SubTrigger key="more-trigger">More</Menu.SubTrigger>
          <Menu.SubContent>
            <Menu.Sub key="cities" defaultOpen onOpenChange={inner}>
              <Menu.SubTrigger key="city-trigger">Cities</Menu.SubTrigger>
              <Menu.SubContent>
                <Menu.Item key="paris" onSelect={select}>
                  Paris
                </Menu.Item>
              </Menu.SubContent>
            </Menu.Sub>
          </Menu.SubContent>
        </Menu.Sub>
      </Menu.Content>
    </Menu>
  )
  let tree!: ReactTestRenderer
  onTestFinished(async () => {
    await act(async () => tree?.unmount())
    if (android) material.commandMenus = previous
  })
  await act(async () => {
    tree = create(scene(true))
  })
  const host = () => tree.root.findByProps({ mode: 'command' }).props
  const navigate = (path: string[]) =>
    act(async () => host().onSubmenuChange({ nativeEvent: { path } }))
  expect(host().submenuPath).toEqual(['more', 'cities'])
  expect(host().menuLongPress).toBe(true)
  await navigate(['more'])
  expect(inner).toHaveBeenCalledExactlyOnceWith(false)
  expect(host().submenuPath).toEqual(['more'])
  await navigate([])
  expect(outer).toHaveBeenCalledExactlyOnceWith(false)
  expect(host().submenuPath).toEqual(['more'])
  await act(async () => tree.update(scene(false)))
  expect(host().submenuPath).toEqual([])
  await navigate(['more'])
  expect(outer).toHaveBeenLastCalledWith(true)
  expect(host().submenuPath).toEqual([])
  await act(async () => tree.update(scene(true)))
  await navigate(['more', 'stale'])
  expect(host().submenuPath).toEqual(['more'])
  await navigate(['more', 'cities'])
  expect(inner).toHaveBeenLastCalledWith(true)
  expect(host().submenuPath).toEqual(['more', 'cities'])
  await act(async () => host().onMenuAction({ nativeEvent: { id: 'paris' } }))
  expect(select).toHaveBeenCalledOnce()
})
