import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View, Text } from 'thestralui/styling'
import { PortalProvider } from 'thestralui/unstyled'
import { SystemPresentation } from '@thestralui/ui/components/overlays/presentation/system-presentation.native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26, isPad: false },
  useWindowDimensions: () => ({ width: 402, height: 874, scale: 3, fontScale: 1 }),
}))

test('an iPhone popover keeps centered content relative to the full sheet width', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree: ReactTestRenderer | undefined
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <PortalProvider>
            <SystemPresentation
              kind="popover"
              anchorID="save"
              open
              onOpenChange={vi.fn()}
            >
              <View testID="center" alignItems="center" height={160}>
                <Text>Details</Text>
              </View>
            </SystemPresentation>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    const body = tree!.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'center'
    )
    let parent = body.parent
    while (parent && !/scrollview/i.test(String(parent.type))) {
      if (typeof parent.type === 'string') {
        const style = Object.assign({}, ...[parent.props.style].flat(Infinity))
        expect(style.alignSelf ?? 'stretch').toBe('stretch')
      }
      parent = parent.parent
    }
    expect(parent).toBeTruthy()
  } finally {
    await act(async () => tree?.unmount())
  }
})
