import { defaultConfig } from '@thestralui/config/v6'
import {
  createThestralUI,
  ThestralUIProvider,
  MessageProvider,
  View,
} from '@thestralui/core'
import { PortalProvider } from '@thestralui/portal'
import { Dialog, Popover } from 'thestralui'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, test, expect } from 'vitest'

let tree: ReactTestRenderer | undefined
const config = createThestralUI(defaultConfig)
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
function Icon() {
  return <View />
}
async function host(child: React.ReactNode) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortalProvider shouldAddRootHost>
          <MessageProvider
            messages={{
              'popover.close': 'Fermer la bulle',
              'dialog.close': 'Fermer cette fenêtre',
            }}
          >
            {child}
          </MessageProvider>
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  return tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === 'target')
    .props
}
test('an icon-only popover close receives its localized name', async () => {
  const p = await host(
    <Popover>
      <Popover.Close testID="target">
        <Icon />
      </Popover.Close>
    </Popover>
  )
  expect(p['aria-label'] ?? p.accessibilityLabel).toBe('Fermer la bulle')
})
test('an explicit aria label replaces all dialog catalog feedback', async () => {
  const p = await host(
    <Dialog>
      <Dialog.Close testID="target" aria-label="Back to cart">
        <Icon />
      </Dialog.Close>
    </Dialog>
  )
  expect(p['aria-label'] ?? p.accessibilityLabel).toBe('Back to cart')
  expect(p.title).toBeUndefined()
  expect(p.accessibilityHint).toBeUndefined()
})
