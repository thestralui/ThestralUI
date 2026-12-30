import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  ThestralUIProvider,
  type ThestralUIElement,
} from 'thestralui/styling'
import { Toast } from '@thestralui/ui/components/overlays/toast/index'
import { render } from '@testing-library/react'
import { createRef } from 'react'
import { expect, test } from 'vitest'

test('the root ref shares the mounted viewport host and releases it on unmount', () => {
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  const root = createRef<ThestralUIElement>()
  const viewport = createRef<ThestralUIElement>()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Toast ref={root}>
        <Toast.Viewport ref={viewport} portalToRoot={false} />
      </Toast>
    </ThestralUIProvider>
  )
  expect(root.current).toBe(page.getByRole('region'))
  expect(viewport.current).toBe(root.current)
  page.unmount()
  expect(root.current).toBeNull()
})
