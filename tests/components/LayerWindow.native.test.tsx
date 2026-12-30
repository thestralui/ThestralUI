import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Portal, PortalProvider } from 'thestralui/unstyled'
import { SystemPresentation } from '@thestralui/ui/components/overlays/presentation/system-presentation'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { isNativeHost } from './nativeRendererHost'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
  useWindowDimensions: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test.each(['sheet', 'popover', 'dialog'] as const)(
  'a nested portal stays inside the UIKit %s window',
  async (kind) => {
    let tree!: ReactTestRenderer
    try {
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config}>
            <PortalProvider>
              <SystemPresentation
                kind={kind}
                open
                anchorID="source"
                onOpenChange={vi.fn()}
              >
                <Portal>
                  <View testID="inner" />
                </Portal>
              </SystemPresentation>
            </PortalProvider>
          </ThestralUIProvider>
        )
      })
      const window = tree.root.find((n) => isNativeHost(n, 'PresentationContentView'))
      expect(
        window.findAll((n) => typeof n.type === 'string' && n.props.testID === 'inner')
      ).toHaveLength(1)
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)
