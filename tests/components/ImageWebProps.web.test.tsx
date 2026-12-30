import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { createImage } from '@thestralui/ui/components/media/image/index'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const Image = createImage({
  Component: ({ fetchPriority }: { fetchPriority?: 'low' | 'auto' | 'high' }) => (
    <img alt="Preview" fetchPriority={fetchPriority} />
  ),
})

test('custom web image hosts retain the browser fetch priority', () => {
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Image src="/preview.png" fetchPriority="high" />
    </ThestralUIProvider>
  )
  try {
    expect(view.getByRole('img').getAttribute('fetchpriority')).toBe('high')
  } finally {
    view.unmount()
  }
})
