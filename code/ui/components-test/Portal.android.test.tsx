import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, Theme, ThestralUIProvider } from '@thestralui/core'
import { Portal, PortalProvider } from '@thestralui/portal'
import { Modal, StatusBar } from 'react-native'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Modal: 'Modal',
  StatusBar: 'StatusBar',
  useColorScheme: () => 'dark',
}))

test('an Android modal applies its surface contrast after show and releases it on close', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const scene = (theme: 'light' | 'dark', open = true) => (
    <ThestralUIProvider config={config} defaultTheme="dark">
      <PortalProvider shouldAddRootHost>
        <Theme name={theme}>
          <Portal accessibilityViewIsModal open={open} />
        </Theme>
      </PortalProvider>
    </ThestralUIProvider>
  )
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(scene('light'))
  })
  try {
    const bars = () => tree.root.findAllByType(StatusBar).map((bar) => bar.props.barStyle)
    const show = () => tree.root.findByType(Modal).props.onShow?.()
    expect(bars()).toEqual([])
    await act(async () => show())
    expect(bars()).toEqual(['dark-content'])
    await act(async () => tree.update(scene('dark')))
    expect(bars()).toEqual(['light-content'])
    await act(async () => tree.update(scene('dark', false)))
    expect(bars()).toEqual([])
    await act(async () => tree.update(scene('light')))
    expect(bars()).toEqual([])
    await act(async () => show())
    expect(bars()).toEqual(['dark-content'])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an Android modal portal extends behind both system bars', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <PortalProvider>
            <Portal accessibilityViewIsModal open />
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    expect(tree.root.findByType(Modal).props).toMatchObject({
      statusBarTranslucent: true,
      navigationBarTranslucent: true,
    })
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('a retained Android sheet keeps one Fabric body while hidden, nested and reopened', async () => {
  const { getNativeCapabilities } = await import('@thestralui/core')
  const { useEffect } = await import('react')
  const module = getNativeCapabilities().modules.ThestralMaterial
  const previous = module.retainedPortals
  module.retainedPortals = true
  const mounted = vi.fn()
  function Form() {
    useEffect(() => {
      mounted()
    }, [])
    return null
  }
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const scene = (open: boolean, nested = false) => (
    <ThestralUIProvider config={config}>
      <PortalProvider>
        <Portal
          hidden={!open}
          accessibilityViewIsModal={open && !nested}
          accessibilityElementsHidden={!open || nested}
          onRequestClose={() => {}}
        >
          <Form />
        </Portal>
      </PortalProvider>
    </ThestralUIProvider>
  )
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(scene(false))
    })
    const host = () =>
      tree.root.find(
        (node) =>
          typeof node.type === 'string' &&
          node.type.includes('MaterialPresentationWindow')
      )
    const initial = host()
    const update = (open: boolean, nested: boolean) =>
      act(async () => tree.update(scene(open, nested)))
    for (const [open, nested] of [
      [true, false],
      [true, true],
      [false, false],
      [true, false],
    ]) {
      await update(open, nested)
      expect(host()).toBe(initial)
      expect(host().props).toMatchObject({ open, readerHidden: !open || nested })
    }
    expect(mounted).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree?.unmount())
    module.retainedPortals = previous
  }
})
