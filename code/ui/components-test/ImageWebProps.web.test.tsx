import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { createImage, Image as WebImage } from '@thestralui/image'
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

test('web images do not advertise unsupported prefetch cancellation', () => {
  expect(WebImage.abortPrefetch).toBeUndefined()
})
