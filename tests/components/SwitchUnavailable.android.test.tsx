import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { focusFocusable } from 'thestralui/unstyled'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})
vi.mock('thestralui/styling', async (load) => ({
  ...(await load<typeof import('thestralui/styling')>()),
  ControlInput: () => null,
}))
test('an unavailable OS host leaves no active label binding', async () => {
  const changed = vi.fn()
  const config = createThestralUI(defaultConfig)
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <Switch native id="missing" onCheckedChange={changed} />
      </ThestralUIProvider>
    )
  })
  try {
    await act(async () => focusFocusable('missing'))
    expect(changed).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree.unmount())
  }
})
