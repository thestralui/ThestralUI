import './configure'
import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  const registry = (globalThis as any).expo.modules
  vi.stubGlobal('expo', {
    modules: {
      ...registry,
      ExpoUI: {},
      ThestralMaterialControls: {
        ...registry.ThestralMaterialControls,
        commandMenus: true,
      },
    },
  })
})

test('a linked ExpoUI installation keeps its configured context menu host', async () => {
  const MenuView = vi.fn(() => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
  const { Menu } = createNativeMenu('ContextMenu')
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <Menu>
        <Menu.Trigger>
          <View />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="save" textValue="Save">
            Save
          </Menu.Item>
        </Menu.Content>
      </Menu>
    )
  })
  expect(MenuView).toHaveBeenCalledOnce()
  await act(async () => tree.unmount())
})

test('Compose context menus use Material roles and close the entire submenu on selection', async () => {
  const { createComposeMenu } =
    await import('../../packages/thestralui/src/setup/native/expoComposeMenu.native')
  const { pressEvent } = await import('@thestralui/test-native/pressEvent')
  const container = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  const DropdownMenu = Object.assign(
    ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    { Trigger: container, Items: container }
  )
  const DropdownMenuItem = Object.assign(
    ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    { Text: container, LeadingIcon: container, TrailingIcon: container }
  )
  const Text = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  const Menu = createComposeMenu(
    {
      DropdownMenu,
      DropdownMenuItem,
      Host: container,
      RNHostView: container,
      Text,
      useMaterialColors: () => ({ error: 'error' }),
    } as unknown as Parameters<typeof createComposeMenu>[0],
    () => ({
      systemLabel: '#123456',
      systemSecondaryLabel: 'subdued',
      systemSecondarySurface: 'container',
    })
  )
  const onOpenMenu = vi.fn()
  const onCloseMenu = vi.fn()
  const onPressAction = vi.fn()
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <Menu
        shouldOpenOnLongPress
        actions={[
          { id: 'skip', title: 'Hidden', attributes: { hidden: true } },
          { id: 'off', title: 'Disabled', attributes: { disabled: true } },
          { id: 'copy', title: 'Copy', state: 'on' },
          {
            id: 'more',
            title: 'More',
            subactions: [
              { id: 'remove', title: 'Remove', attributes: { destructive: true } },
            ],
          },
        ]}
        onOpenMenu={onOpenMenu}
        onCloseMenu={onCloseMenu}
        onPressAction={onPressAction}
      />
    )
  })
  const trigger = tree.root.findAll((node) => !!node.props.onStartShouldSetResponder)[0]
  vi.useFakeTimers()
  try {
    await act(async () => {
      trigger.props.onResponderGrant(pressEvent())
      trigger.props.onResponderRelease(pressEvent())
    })
    expect(onOpenMenu).not.toHaveBeenCalled()
    await act(async () => {
      trigger.props.onResponderGrant(pressEvent())
      vi.advanceTimersByTime(600)
      trigger.props.onResponderRelease(pressEvent())
    })
  } finally {
    vi.useRealTimers()
  }
  expect(onOpenMenu).toHaveBeenCalledOnce()
  const [menu, submenu] = tree.root.findAllByType(DropdownMenu)
  expect(menu.props).toMatchObject({ expanded: true, color: 'container' })
  const labels = tree.root.findAllByType(Text)
  expect(labels.map((label) => label.props.children)).toEqual([
    'Disabled',
    'Copy',
    '✓',
    'More',
    'Remove',
  ])
  expect(labels.every((label) => label.props.style.typography === 'labelLarge')).toBe(
    true
  )
  const [disabled, checked, more, remove] = tree.root.findAllByType(DropdownMenuItem)
  expect(disabled.props.enabled).toBe(false)
  expect(checked.props.elementColors).toMatchObject({
    textColor: '#123456',
    trailingIconColor: 'subdued',
  })
  expect(remove.props.elementColors.textColor).toBe('error')
  await act(async () => more.props.onClick())
  expect(submenu.props.expanded).toBe(true)
  await act(async () => remove.props.onClick())
  expect(onPressAction).toHaveBeenCalledWith({ nativeEvent: { event: 'remove' } })
  expect(onCloseMenu).toHaveBeenCalledOnce()
  expect(menu.props.expanded).toBe(false)
  expect(submenu.props.expanded).toBe(false)
  await act(async () => tree.unmount())
})
