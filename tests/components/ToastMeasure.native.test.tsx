import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { toast, Toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a layout delivered when a stack collapses is kept for the next card', async () => {
  let tree!: ReactTestRenderer
  vi.useFakeTimers()
  function list(expand: boolean) {
    return (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Toast reducedMotion expand={expand} duration={Infinity}>
          <Toast.List />
        </Toast>
      </ThestralUIProvider>
    )
  }
  try {
    await act(async () => {
      tree = create(list(true))
    })
    await act(async () => {
      toast('Back')
      toast('Front')
    })
    await act(async () => {
      tree.update(list(false))
    })
    const cards = tree.root.findAll(
      (node) => typeof node.type === 'string' && node.props.role === 'status'
    )
    await act(async () => {
      cards[0].props.onLayout({ nativeEvent: { layout: { height: 117 } } })
    })
    await act(async () => {
      vi.advanceTimersByTime(400)
    })
    const positions = tree.root.findAll(
      (node) =>
        typeof node.type === 'string' &&
        Object.assign({}, ...[node.props.style].flat(Infinity)).position === 'absolute'
    )
    expect(Object.assign({}, ...[positions[1].props.style].flat(Infinity)).height).toBe(
      117
    )
  } finally {
    await act(async () => tree.unmount())
    toast.dismiss()
    vi.useRealTimers()
  }
})
