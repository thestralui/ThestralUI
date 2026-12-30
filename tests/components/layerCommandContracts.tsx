import { Module } from 'node:module'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Dismissable } from 'thestralui/unstyled'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { Portal, PortalProvider } from 'thestralui/unstyled'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterAll, afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => vi.stubGlobal('expo', { modules: { ThestralBehaviours: {} } }))
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: process.env.TEST_NATIVE_PLATFORM ?? 'ios', Version: 26 },
  Modal: 'Modal',
  StatusBar: 'StatusBar',
  BackHandler: { addEventListener: () => ({ remove() {} }) },
}))

const original = Module.prototype.require
const loader = vi.spyOn(Module.prototype, 'require').mockImplementation(function (
  this: Module,
  id: string
) {
  return id === 'expo-modules-core'
    ? { requireNativeViewManager: (module: string, name: string) => module + '.' + name }
    : original.call(this, id)
})
afterAll(() => {
  loader.mockRestore()
  vi.unstubAllGlobals()
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
const scopes = () =>
  tree.root.findAll((n) => String(n.type) === 'ThestralBehaviours.CommandScopeView')
const escape = (scope: ReturnType<typeof scopes>[number]) => {
  const { commands, onInvoke } = scope.props
  expect(commands).toEqual([expect.objectContaining({ key: 'Escape', enabled: true })])
  onInvoke({ nativeEvent: { value: commands[0].id } })
}

if (process.env.TEST_NATIVE_PLATFORM !== 'android') {
  test('the mounted iOS portal contains its controls only while it is modal and visible', async () => {
    const scene = (open: boolean) => (
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <Portal
            accessibilityViewIsModal
            accessibilityElementsHidden={!open}
            onRequestClose={vi.fn()}
          >
            <Dismissable onDismiss={vi.fn()}>
              <View testID="content" />
            </Dismissable>
          </Portal>
        </PortalProvider>
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(scene(true))
    })
    expect(scopes()).toHaveLength(1)
    const host = scopes()[0]!
    expect(host.findByProps({ testID: 'content' })).toBeDefined()
    expect(host.props.containsFocus).toBe(true)
    await act(async () => tree.update(scene(false)))
    expect(scopes()[0]).toBe(host)
    expect(host.props.containsFocus).toBe(false)
    expect(host.props.commands).toEqual([])
    expect(scopes().filter((scope) => scope.props.commands.length)).toHaveLength(0)
  })
}

test.each([false, true])(
  'Escape targets the current popup, respects cancellation and leaves the dialog open (asChild=%s)',
  async (asChild) => {
    const parent = vi.fn()
    const child = vi.fn()
    const before = vi.fn((event: { cancel(): void }) => event.cancel())
    const scene = (open: boolean, cancel: boolean) => (
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <Dialog open onOpenChange={parent}>
            <Dialog.Portal>
              <Dialog.Content>
                <Popover scope="popup" native={false} open={open} onOpenChange={child}>
                  <Popover.Trigger scope="popup" />
                  <Popover.Content
                    asChild={asChild}
                    scope="popup"
                    onEscapeKeyDown={cancel ? before : undefined}
                  >
                    <View />
                  </Popover.Content>
                </Popover>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog>
        </PortalProvider>
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(scene(true, true))
    })
    const active = () => scopes().filter((scope) => scope.props.commands.length)
    expect(active()).toHaveLength(2)
    await act(async () => escape(active().at(-1)!))
    expect(before).toHaveBeenCalledOnce()
    expect(child).not.toHaveBeenCalled()
    await act(async () => tree.update(scene(true, false)))
    await act(async () => escape(active().at(-1)!))
    expect(child).toHaveBeenCalledExactlyOnceWith(false, 'press')
    expect(parent).not.toHaveBeenCalled()
    await act(async () => tree.update(scene(false, false)))
    expect(active()).toHaveLength(1)
    await act(async () => escape(active()[0]!))
    expect(parent).toHaveBeenCalledExactlyOnceWith(false)
  }
)

test('an inline Dismissable cancels only Escape and retires the command when closed', async () => {
  const dismiss = vi.fn()
  const before = vi.fn((event: { cancel(): void }) => event.cancel())
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Dismissable onEscapeKeyDown={before} onDismiss={dismiss} forceUnmount={!open}>
        <View />
      </Dismissable>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = create(scene(true))
  })
  expect(scopes()).toHaveLength(1)
  const scope = scopes()[0]!
  await act(async () => scope.props.onInvoke({ nativeEvent: { value: 'unrelated' } }))
  expect(before).not.toHaveBeenCalled()
  await act(async () => escape(scope))
  expect(before).toHaveBeenCalledOnce()
  expect(dismiss).not.toHaveBeenCalled()
  const { commands, onInvoke } = scope.props
  await act(async () => tree.update(scene(false)))
  expect(scopes().filter((scope) => scope.props.commands.length)).toHaveLength(0)
  await act(async () => onInvoke({ nativeEvent: { value: commands[0].id } }))
  expect(before).toHaveBeenCalledOnce()
})

test('the dialog command consults its content before dismissing and honors a locked owner', async () => {
  const close = vi.fn()
  const before = vi.fn((event: { cancel(): void }) => event.cancel())
  const scene = (cancelable: boolean, cancel: boolean) => (
    <ThestralUIProvider config={config}>
      <PortalProvider>
        <Dialog open cancelable={cancelable} onOpenChange={close}>
          <Dialog.Portal>
            <Dialog.Content onEscapeKeyDown={cancel ? before : undefined}>
              <View />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = create(scene(true, true))
  })
  expect(scopes()).toHaveLength(1)
  await act(async () => escape(scopes()[0]!))
  expect(before).toHaveBeenCalledOnce()
  expect(close).not.toHaveBeenCalled()
  await act(async () => tree.update(scene(false, false)))
  await act(async () => escape(scopes()[0]!))
  expect(close).not.toHaveBeenCalled()
  await act(async () => tree.update(scene(true, false)))
  await act(async () => escape(scopes()[0]!))
  expect(close).toHaveBeenCalledExactlyOnceWith(false)
})

test('a portaled menu routes Escape through the cancelable menu handler exactly once', async () => {
  const { Menu } = await import('@thestralui/ui/components/overlays/menu/index')
  const close = vi.fn()
  const before = vi.fn((event: { cancel(): void }) => event.cancel())
  const scene = (cancel: boolean) => (
    <ThestralUIProvider config={config}>
      <PortalProvider>
        <Menu native={false} open modal onOpenChange={close}>
          <Menu.Trigger>
            <View />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content onEscapeKeyDown={cancel ? before : undefined}>
              <Menu.Item key="save">Save</Menu.Item>
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = create(scene(true))
  })
  expect(scopes()).toHaveLength(1)
  await act(async () => escape(scopes()[0]!))
  expect(before).toHaveBeenCalledOnce()
  expect(close).not.toHaveBeenCalled()
  await act(async () => tree.update(scene(false)))
  await act(async () => escape(scopes()[0]!))
  expect(close).toHaveBeenCalledExactlyOnceWith(false)
})
