import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { useNativeFocusReturn } from '@thestralui/ui/components/overlays/dialog/use-native-focus-return.native'
import { useMenuFocus } from '@thestralui/ui/components/overlays/menu/use-menu-focus.native'
import { usePopoverFocus } from '@thestralui/ui/components/overlays/popover/use-popover-focus.native'
import { useSelectFocusReturn } from '@thestralui/ui/components/forms/select/use-select-focus-return.native'
import { useRef } from 'react'
import { PortalProvider } from 'thestralui/unstyled'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const focus = vi.hoisted(() => vi.fn())
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
  AccessibilityInfo: { sendAccessibilityEvent: focus },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
const nodes = new Map<string, object>()
function createNodeMock({ props }: { props: unknown }) {
  const id = (props as { testID?: string }).testID
  if (!id) return null
  if (!nodes.has(id))
    nodes.set(id, { id, focus() {}, measure() {}, measureInWindow() {} })
  return nodes.get(id)
}
const wrap = (child: React.ReactNode) => (
  <ThestralUIProvider config={config}>
    <PortalProvider>{child}</PortalProvider>
  </ThestralUIProvider>
)
afterEach(async () => {
  await act(async () => tree?.unmount())
  nodes.clear()
  focus.mockClear()
})

test.each([
  ['dialog', Dialog],
  ['alert', AlertDialog],
] as const)(
  'a drawn %s focuses the title once on open without grouping its actions',
  async (_name, Root) => {
    const scene = (open: boolean) =>
      wrap(
        <Root open={open}>
          <Root.Trigger testID="trigger">
            <View />
          </Root.Trigger>
          <Root.Portal>
            <Root.Content testID="card">
              <Root.Title testID="heading">Edit trip</Root.Title>
              <View testID="save" />
            </Root.Content>
          </Root.Portal>
        </Root>
      )
    await act(async () => {
      tree = create(scene(false), { createNodeMock })
    })
    expect(focus).not.toHaveBeenCalled()
    await act(async () => tree.update(scene(true)))
    await act(async () => tree.update(scene(true)))
    expect(focus).toHaveBeenCalledExactlyOnceWith(nodes.get('heading'), 'focus')
    expect(tree.root.findByProps({ testID: 'card' }).props.accessible).not.toBe(true)
    await act(async () => tree.update(scene(false)))
    expect(focus).toHaveBeenLastCalledWith(nodes.get('trigger'), 'focus')
  }
)

test.each([
  ['menu', Menu],
  ['context', ContextMenu],
] as const)(
  'drawn %s focuses the first enabled item, then its launcher',
  async (_name, Root) => {
    const scene = (open: boolean) =>
      wrap(
        <Root native={false} scope="actions" open={open}>
          <Root.Trigger scope="actions" testID="launcher">
            <View />
          </Root.Trigger>
          <Root.Portal scope="actions">
            <Root.Content scope="actions">
              <Root.Item scope="actions" key="locked" testID="locked" disabled>
                Locked
              </Root.Item>
              <Root.Item scope="actions" key="save" testID="first">
                Save
              </Root.Item>
            </Root.Content>
          </Root.Portal>
        </Root>
      )
    await act(async () => {
      tree = create(scene(true), { createNodeMock })
    })
    expect(focus).toHaveBeenCalledExactlyOnceWith(nodes.get('first'), 'focus')
    await act(async () => tree.update(scene(false)))
    expect(focus).toHaveBeenLastCalledWith(nodes.get('launcher'), 'focus')
  }
)
test('a submenu returns focus to its own parent item', async () => {
  const scene = (sub: boolean) =>
    wrap(
      <Menu scope="trip" native={false} open>
        <Menu.Trigger scope="trip" testID="root">
          <View />
        </Menu.Trigger>
        <Menu.Content scope="trip">
          <Menu.Sub scope="trip" open={sub}>
            <Menu.SubTrigger scope="trip" key="more" testID="more">
              More
            </Menu.SubTrigger>
            <Menu.SubContent scope="trip">
              <Menu.Item scope="trip" key="invite" testID="invite">
                Invite
              </Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Content>
      </Menu>
    )
  await act(async () => {
    tree = create(scene(false), { createNodeMock })
  })
  focus.mockClear()
  await act(async () => tree.update(scene(true)))
  expect(focus).toHaveBeenLastCalledWith(nodes.get('invite'), 'focus')
  await act(async () => tree.update(scene(false)))
  expect(focus).toHaveBeenLastCalledWith(nodes.get('more'), 'focus')
})
test('the drawn popover moves reader focus inside its modal portal and back on close', async () => {
  const scene = (open: boolean) =>
    wrap(
      <Popover native={false} scope="trip" open={open}>
        <Popover.Trigger scope="trip" testID="launcher">
          <View />
        </Popover.Trigger>
        <Popover.Content
          scope="trip"
          testID="panel"
          accessible
          accessibilityLabel="More actions"
        >
          <View />
        </Popover.Content>
      </Popover>
    )
  await act(async () => {
    tree = create(scene(true), { createNodeMock })
  })
  expect(focus).toHaveBeenCalledExactlyOnceWith(nodes.get('panel'), 'focus')
  expect(
    tree.root.findAll(
      (n) => typeof n.type === 'string' && n.props.accessibilityViewIsModal
    )
  ).toHaveLength(1)
  await act(async () => tree.update(scene(false)))
  expect(focus).toHaveBeenLastCalledWith(nodes.get('launcher'), 'focus')
})

test.each(['lazy', 'disabled', 'no return', 'cancel return'] as const)(
  'drawn popover respects %s focus behavior',
  async (mode) => {
    const onClose = vi.fn((event: { cancel(): void }) => event.cancel())
    const scene = (open: boolean) =>
      wrap(
        <Popover native={false} scope="options" open={open}>
          <Popover.Trigger scope="options" testID="launcher">
            <View />
          </Popover.Trigger>
          <Popover.Content
            scope="options"
            testID="panel"
            accessible
            accessibilityLabel="More actions"
            lazyMount={mode === 'lazy'}
            alwaysDisable={{ focus: mode === 'disabled' }}
            onCloseAutoFocus={
              mode === 'no return'
                ? false
                : mode === 'cancel return'
                  ? onClose
                  : undefined
            }
          >
            <View />
          </Popover.Content>
        </Popover>
      )
    await act(async () => {
      tree = create(scene(true), { createNodeMock })
    })
    if (mode === 'disabled') expect(focus).not.toHaveBeenCalled()
    else expect(focus).toHaveBeenCalledExactlyOnceWith(nodes.get('panel'), 'focus')
    focus.mockClear()
    await act(async () => tree.update(scene(false)))
    if (mode === 'lazy')
      expect(focus).toHaveBeenCalledExactlyOnceWith(nodes.get('launcher'), 'focus')
    else expect(focus).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(mode === 'cancel return' ? 1 : 0)
  }
)

test.each(['dialog', 'popover', 'menu', 'select'] as const)(
  '%s returns reader focus to the host inside an Expo launcher and skips a detached host',
  async (kind) => {
    const host = { isConnected: true }
    const wrapper = { getNativeRef: vi.fn((): typeof host | null => host) }
    const panel = { id: 'panel' }
    const items = () => [{ ref: { current: panel }, disabled: false }]
    function Scene({ open }: { open: boolean }) {
      const ref = useRef<React.ComponentRef<typeof View>>(null)
      useNativeFocusReturn(kind === 'dialog' && open, ref)
      usePopoverFocus(kind === 'popover' && open, panel, ref, undefined, undefined)
      useMenuFocus(kind === 'menu' && open, items, ref)
      const select = useSelectFocusReturn(kind === 'select' && open)
      return <View ref={kind === 'select' ? select : ref} testID="launch" />
    }
    const frames = new Map<number, () => void>()
    let next = 0
    try {
      vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
        frames.set(++next, fn)
        return next
      })
      vi.stubGlobal('cancelAnimationFrame', (key: number) => frames.delete(key))
      nodes.set('launch', wrapper)
      await act(async () => {
        tree = create(wrap(<Scene open />), { createNodeMock })
      })
      async function close() {
        focus.mockClear()
        await act(async () => tree.update(wrap(<Scene open={false} />)))
        await act(async () => {
          for (const pending of frames.values()) pending()
          frames.clear()
        })
      }
      await close()
      expect(focus).toHaveBeenCalledExactlyOnceWith(host, 'focus')

      // A GlassButton's accessible element is the UIButton inside the Expo host.
      const focusButtonForVoiceOver = vi.fn(async () => {})
      Object.assign(wrapper, { focusButtonForVoiceOver })
      await act(async () => tree.update(wrap(<Scene open />)))
      await close()
      expect(focusButtonForVoiceOver).toHaveBeenCalledOnce()
      expect(focus).not.toHaveBeenCalled()

      await act(async () => tree.update(wrap(<Scene open />)))
      wrapper.getNativeRef.mockReturnValue(null)
      await close()
      expect(focusButtonForVoiceOver).toHaveBeenCalledOnce()
      expect(focus).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  }
)
