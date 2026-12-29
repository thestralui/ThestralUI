import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { usePresence } from 'thestralui/unstyled'
import { createBaseMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { getPortal } from 'thestralui/native'
import { PortalProvider } from 'thestralui/unstyled'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const { Menu } = createBaseMenu()

test('a drawn menu in a fallback native portal finishes its registered exit before removal', async () => {
  const portal = getPortal()
  const previous = portal.state
  portal.set({ enabled: false, type: null })
  const exiting = vi.fn()
  function Panel() {
    const [present, remove] = usePresence()
    if (!present) exiting(remove)
    return <View testID="panel" />
  }
  const show = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <PortalProvider shouldAddRootHost>
        <Menu open={open}>
          <Menu.Portal>
            <Panel />
          </Menu.Portal>
        </Menu>
      </PortalProvider>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(show(true))
    })
    await act(async () => tree.update(show(false)))
    const finish = exiting.mock.lastCall?.[0]
    expect(finish).toBeTypeOf('function')
    expect(tree.root.findAllByProps({ testID: 'panel' }).length).toBeGreaterThan(0)
    await act(async () => finish!())
    expect(tree.root.findAllByProps({ testID: 'panel' })).toHaveLength(0)
  } finally {
    await act(async () => tree?.unmount())
    portal.set(previous)
  }
})

test('a closing menu releases the dismissal surface before its exit finishes', async () => {
  const changed = vi.fn()
  function Panel() {
    usePresence()
    return <View testID="frozen" />
  }
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <PortalProvider>
        <Menu open={open} onOpenChange={changed}>
          <Menu.Portal>
            <Panel />
          </Menu.Portal>
        </Menu>
      </PortalProvider>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(true))
    })
    const catchers = () =>
      tree.root.findAll(
        (n) => n.props.position === 'absolute' && n.props.inset === 0 && !!n.props.onPress
      )
    expect(catchers().length).toBeGreaterThan(0)
    const press = catchers().at(-1)!.props.onPress
    await act(async () => tree.update(scene(false)))
    expect(tree.root.findAllByProps({ testID: 'frozen' }).length).toBeGreaterThan(0)
    expect(catchers()).toHaveLength(0)
    await act(async () => press({}))
    expect(changed).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('a portaled submenu uses its root dismissal surface', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <PortalProvider>
            <Menu open>
              <Menu.Portal>
                <View testID="parent" />
              </Menu.Portal>
              <Menu.Sub scope="MenuContext" open>
                <Menu.Portal scope="MenuContext">
                  <View testID="child" />
                </Menu.Portal>
              </Menu.Sub>
            </Menu>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    expect(tree.root.findAllByProps({ testID: 'child' }).length).toBeGreaterThan(0)
    expect(
      tree.root.findAll(
        (n) =>
          typeof n.type === 'string' &&
          n.props.accessibilityLabel &&
          n.props.onResponderGrant
      )
    ).toHaveLength(1)
  } finally {
    await act(async () => tree?.unmount())
  }
})
