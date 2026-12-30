import { Alert, type AlertProps } from '@thestralui/private-ui/alert'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
const announce = vi.hoisted(() => vi.fn())
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  AccessibilityInfo: { announceForAccessibility: announce },
}))

const config = createThestralUI(defaultConfig)

test('updates the Android live region when a status becomes urgent', async () => {
  const screen = (props: AlertProps) => (
    <ThestralUIProvider config={config} defaultTheme="dark">
      <Alert {...props} />
    </ThestralUIProvider>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(screen({ description: 'Uploading' }))
  })
  try {
    const message = () =>
      tree.root.find(
        (node) => typeof node.type === 'string' && node.props.accessible === true
      )
    const region = message()
    expect(announce).toHaveBeenCalledExactlyOnceWith('Uploading')
    expect(region.props).toMatchObject({
      accessibilityLabel: 'Uploading',
      accessibilityRole: 'text',
      accessibilityLiveRegion: 'polite',
      role: 'status',
    })
    await act(async () =>
      tree.update(screen({ variant: 'warning', title: 'Upload paused' }))
    )
    expect(message()).toBe(region)
    expect(announce).toHaveBeenCalledTimes(1)
    expect(region.props).toMatchObject({
      accessibilityLabel: 'Upload paused',
      accessibilityRole: 'alert',
      accessibilityLiveRegion: 'assertive',
      role: 'alert',
    })
  } finally {
    await act(async () => tree.unmount())
  }
})
