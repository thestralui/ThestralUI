import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { Button } from 'thestralui'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { Alert } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Alert: { alert: vi.fn() },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
  vi.clearAllMocks()
})

test.each(['Action', 'Cancel', 'Destructive'] as const)(
  'native alert composes a slotted %s button before its owner',
  async (part) => {
    const order: string[] = []
    const Action = AlertDialog[part]
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <AlertDialog native defaultOpen>
            <AlertDialog.Title>Remove?</AlertDialog.Title>
            <Action asChild onPress={() => order.push('owner')}>
              <Button onPress={() => order.push('child')}>Remove</Button>
            </Action>
          </AlertDialog>
        </ThestralUIProvider>
      )
    })
    await act(async () => vi.mocked(Alert.alert).mock.calls[0][2]?.[0].onPress?.())
    expect(order).toEqual(['child', 'owner'])
  }
)

test.each([false, true])(
  'Sheet.Container slots the supplied list with offscreen adjustment %s',
  async (adjust) => {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Sheet open snapPoints={[50]}>
            <Sheet.Container
              asChild
              testID="list"
              adjustPaddingForOffscreenContent={adjust}
            >
              <View accessibilityLabel="Trips" />
            </Sheet.Container>
          </Sheet>
        </ThestralUIProvider>
      )
    })
    const list = tree.root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'list'
    )
    expect(list.props.accessibilityLabel).toBe('Trips')
  }
)
