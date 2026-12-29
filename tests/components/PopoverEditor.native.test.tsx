import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { PortalProvider } from '@thestralui/portal'
import { Popover } from '../thestralui/src/components/Popover'
import { Input } from '@thestralui/input'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a native popover lets an empty editor fill its content width', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <PortalProvider>
            <Popover open>
              <Popover.Content testID="panel" width={270}>
                <Input testID="editor" />
              </Popover.Content>
            </Popover>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    const panel = tree.root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'panel'
    )
    expect(panel.findAll((n) => n.props.testID === 'editor').length).toBeGreaterThan(0)
    expect(Object.assign({}, ...[panel.props.style].flat(Infinity)).alignItems).toBe(
      'stretch'
    )
  } finally {
    await act(async () => tree?.unmount())
  }
})
