import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Toast, toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, render } from '@testing-library/react'
import { expect, test } from 'vitest'
test('an expanded stack that exceeds the window exposes a bounded scroll area', () => {
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Toast duration={Infinity} reducedMotion expand toastHeight={window.innerHeight}>
        <Toast.Viewport portalToRoot={false}>
          <Toast.List />
        </Toast.Viewport>
      </Toast>
    </ThestralUIProvider>
  )
  try {
    act(() => {
      toast('First', { action: { label: 'Retry' } })
      toast('Second')
    })
    let node: HTMLElement | null = page.getByText('Retry')
    while (node && getComputedStyle(node).overflowY !== 'auto') node = node.parentElement
    expect(node).not.toBeNull()
    expect(Number.parseFloat(getComputedStyle(node!).maxHeight)).toBeLessThanOrEqual(
      window.innerHeight
    )
  } finally {
    page.unmount()
    toast.dismiss()
  }
})
