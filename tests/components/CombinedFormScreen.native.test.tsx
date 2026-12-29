import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { PortalProvider } from 'thestralui/unstyled'
import { toast } from '@thestralui/ui/components/overlays/toast/index'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test } from 'vitest'
import { CombinedFormScreen } from '../../apps/harness/src/usecases/CombinedFormScreen'

const config = createThestralUI(getDefaultThestralUIConfig())

test('saves a weekly digest through the native settings controls', async () => {
  let screen: TestRenderer.ReactTestRenderer
  await act(async () => {
    screen = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortalProvider shouldAddRootHost>
          <CombinedFormScreen />
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  const press = async (id: string) => {
    const nodes = screen.root.findAll(
      (node) => node.props.testID === id && typeof node.props.onPress === 'function'
    )
    const control = nodes.at(-1)
    expect(control, id).toBeDefined()
    await act(async () => control!.props.onPress({}))
  }
  const hasText = (text: string) =>
    screen.root.findAll(
      (node) => typeof node.type === 'string' && node.children.includes(text)
    ).length > 0
  try {
    await press('notifications-tab')
    await press('digest')
    await press('frequency')
    await press('frequency-Weekly')
    await press('review')
    expect(hasText('Weekly digest')).toBe(true)
    await press('cancel')
    expect(hasText('Save notification settings?')).toBe(false)
    await press('review')
    await press('confirm')
    expect(hasText('Preferences saved')).toBe(true)
    await press('account-tab')
    await press('saved-details')
    expect(hasText('Weekly digest')).toBe(true)
    await press('close-details')
  } finally {
    await act(async () => {
      toast.dismiss()
      screen.unmount()
    })
  }
})
