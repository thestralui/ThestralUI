import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  ThestralUIProvider,
  createThestralUI,
  MessageProvider,
  View,
} from 'thestralui/styling'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { PortalProvider } from 'thestralui/unstyled'
import { Popover, Sheet } from 'thestralui'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import type { ReactNode } from 'react'

vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  return {
    ...rn,
    Modal: 'Modal',
    Platform: { ...rn.Platform, OS: process.env.TEST_NATIVE_PLATFORM ?? 'ios' },
  }
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
async function mount(children: ReactNode) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <MessageProvider
          messages={{
            'menu.close': 'Dismiss commands',
            'popover.close': 'Dismiss details',
            'sheet.close': 'Dismiss panel',
          }}
        >
          <PortalProvider shouldAddRootHost>{children}</PortalProvider>
        </MessageProvider>
      </ThestralUIProvider>
    )
  })
}

test('the sheet dismissal action is named and the handle has room inside its parent', async () => {
  await mount(
    <Sheet open modal snapPoints={[55, 25]}>
      <Sheet.Overlay testID="overlay" />
      <Sheet.Handle testID="handle" />
      <Sheet.Container>
        <Sheet.ScrollView>
          <View height={75} />
        </Sheet.ScrollView>
      </Sheet.Container>
    </Sheet>
  )
  const host = (id: string) =>
    tree.root.find((node) => typeof node.type === 'string' && node.props.testID === id)
  expect(host('overlay').props.accessibilityLabel).toBe('Dismiss panel')
  const { style, hitSlop } = host('handle').props
  const { marginTop, marginBottom, height } = Object.assign({}, ...[style].flat(Infinity))
  const density = 2.625
  const floorToPixel = (size: number) => Math.floor(size * density) / density
  const available =
    floorToPixel(Math.min(marginTop, hitSlop.top)) +
    floorToPixel(height) +
    floorToPixel(Math.min(marginBottom, hitSlop.bottom))
  expect(available).toBeGreaterThanOrEqual(
    process.env.TEST_NATIVE_PLATFORM === 'android' ? 48 : 44
  )
})

test('the popover dismissal action has a name independent of the trigger', async () => {
  await mount(
    <Popover open>
      <Popover.Trigger aria-label="Show details" />
      <Popover.Content>
        <View height={32} />
      </Popover.Content>
    </Popover>
  )
  const dismiss = tree.root.findAll(
    (node) =>
      typeof node.type === 'string' && node.props.accessibilityLabel === 'Dismiss details'
  )
  expect(dismiss).toHaveLength(1)
})

test('the native menu portal names its dismissal action and closes the menu', async () => {
  const change = vi.fn()
  await mount(
    <Menu open native={false} onOpenChange={change}>
      <Menu.Trigger aria-label="Commands" />
      <Menu.Portal>
        <Menu.Content>
          <Menu.Item textValue="Details">
            <Menu.ItemTitle>Details</Menu.ItemTitle>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
  const backdrop = tree.root.find(
    (node) =>
      typeof node.type === 'string' &&
      node.props.accessibilityLabel === 'Dismiss commands'
  )
  await act(async () => {
    backdrop.props.onResponderGrant(pressEvent())
    backdrop.props.onResponderRelease(pressEvent())
  })
  expect(change).toHaveBeenCalledWith(false)
})

test('same-style adjacent native menu items reserve a full target in layout', async () => {
  await mount(
    <Menu open native={false}>
      <Menu.Trigger>
        <View />
      </Menu.Trigger>
      <Menu.Content>
        <Menu.Item testID="first">
          <Menu.ItemTitle>Details</Menu.ItemTitle>
        </Menu.Item>
        <Menu.Item testID="next">
          <Menu.ItemTitle>Close</Menu.ItemTitle>
        </Menu.Item>
      </Menu.Content>
    </Menu>
  )
  const target = process.env.TEST_NATIVE_PLATFORM === 'android' ? 48 : 44
  for (const id of ['first', 'next']) {
    const row = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === id
    )
    const style = Object.assign({}, ...[row.props.style].flat(Infinity))
    expect(style.minHeight).toBeGreaterThanOrEqual(target)
    expect(style.minWidth).toBeGreaterThanOrEqual(target)
  }
})
