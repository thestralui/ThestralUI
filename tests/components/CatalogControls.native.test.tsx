import { defaultConfig } from 'thestralui/presets/v6'
import {
  createThestralUI,
  ThestralUIProvider,
  MessageProvider,
  View,
} from 'thestralui/styling'
import { PortalProvider } from 'thestralui/unstyled'
import { Dialog, Popover, Sheet, Slider } from 'thestralui'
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
test('the caller names the dialog close ahead of its default', async () => {
  const p = await host(
    <Dialog>
      <Dialog.Close testID="target" accessibilityLabel="Leave">
        <Icon />
      </Dialog.Close>
    </Dialog>
  )
  expect(p['aria-label'] ?? p.accessibilityLabel).toBe('Leave')
})
test('the caller names the sheet handle ahead of its default', async () => {
  const p = await host(
    <Sheet defaultOpen snapPoints={[80, 40]}>
      <Sheet.Handle testID="target" accessibilityLabel="Adjust the cart" />
      <Sheet.Container />
    </Sheet>
  )
  expect(p['aria-label'] ?? p.accessibilityLabel).toBe('Adjust the cart')
})
test('the caller names a slider thumb ahead of its default', async () => {
  const p = await host(
    <Slider defaultValue={[10, 90]}>
      <Slider.Thumb index={0} testID="target" accessibilityLabel="Lower budget" />
      <Slider.Thumb index={1} />
    </Slider>
  )
  expect(p['aria-label'] ?? p.accessibilityLabel).toBe('Lower budget')
})
