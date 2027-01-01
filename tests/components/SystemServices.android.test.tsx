import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { SystemServiceButton } from 'thestralui/glass/native'
import { Pressable } from 'react-native'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

test('Android offers only the app action for unavailable Apple services', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const apple = vi.fn()
  const alternative = vi.fn()
  for (const kind of ['applePay', 'appleWallet', 'appleSignIn'] as const) {
    const button = (fallback?: React.ReactNode) => (
      <ThestralUIProvider config={config}>
        <SystemServiceButton kind={kind} onPress={apple} fallback={fallback} />
      </ThestralUIProvider>
    )
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(button(<Pressable onPress={alternative} testID="alternative" />))
      })
      tree.root.findByType(Pressable).props.onPress()
      await act(async () => tree.update(button()))
      expect(tree.root.findByType(SystemServiceButton).children).toEqual([])
    } finally {
      await act(async () => tree?.unmount())
    }
  }
  expect(alternative).toHaveBeenCalledTimes(3)
  expect(apple).not.toHaveBeenCalled()
})
