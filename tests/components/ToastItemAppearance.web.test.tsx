import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { toast, Toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, render } from '@testing-library/react'
import { expect, test } from 'vitest'

test('the default card receives its message style and class name', () => {
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Toast duration={Infinity} reducedMotion>
        <Toast.List />
      </Toast>
    </ThestralUIProvider>
  )
  try {
    act(() => {
      toast('Notice', { className: 'notice-body', style: { paddingTop: 27 } })
    })
    const element = page.getByRole('status')
    expect(element.classList.contains('notice-body')).toBe(true)
    expect(getComputedStyle(element).paddingTop).toBe('27px')
  } finally {
    page.unmount()
    toast.dismiss()
  }
})
