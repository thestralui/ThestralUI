import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Toast, toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const announce = vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
  return vi.fn()
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  AccessibilityInfo: { announceForAccessibilityWithOptions: announce },
}))

test('a visible iOS error is announced once with its description', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Toast duration={Infinity} reducedMotion>
            <Toast.List />
          </Toast>
        </ThestralUIProvider>
      )
    })
    await act(async () => {
      toast.error('Failed', { description: 'Check network' })
    })
    expect(announce).toHaveBeenCalledExactlyOnceWith('Failed. Check network', {
      queue: false,
    })
  } finally {
    await act(async () => tree.unmount())
    toast.dismiss()
  }
})
