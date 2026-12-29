import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('the public switch ref points at the native control and clears on detach', async () => {
  const ref = vi.fn()
  const handle = { measure: vi.fn() }
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <Switch native ref={ref} />
      </ThestralUIProvider>,
      {
        createNodeMock: (node) => (node.type === 'MaterialInputView' ? handle : null),
      }
    )
  })
  try {
    expect(ref).toHaveBeenCalledWith(handle)
  } finally {
    await act(async () => tree.unmount())
  }
  expect(ref).toHaveBeenLastCalledWith(null)
})
