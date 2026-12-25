import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { usePresence } from '@thestralui/animate-presence'
import { createBaseMenu } from '@thestralui/create-menu'
import { getPortal } from '@thestralui/native'
import { PortalProvider } from '@thestralui/portal'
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
