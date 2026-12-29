import '@testing-library/jest-dom'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Skeleton } from '@thestralui/private-ui/skeleton'
import { DirectionProvider } from 'thestralui/hooks'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('a multiline placeholder exposes one named, busy loading indicator', () => {
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <DirectionProvider dir="rtl">
        <Skeleton shape="text" lines={3} aria-label="Loading messages" />
      </DirectionProvider>
    </ThestralUIProvider>
  )
  const indicator = view.getByRole('progressbar', { name: 'Loading messages' })
  expect(view.getAllByRole('progressbar')).toEqual([indicator])
  expect(indicator).toHaveAttribute('aria-busy', 'true')
  expect(indicator).toHaveAttribute('dir', 'rtl')
  expect(indicator.querySelectorAll(':scope > [aria-hidden="true"]')).toHaveLength(3)
  expect(indicator).not.toHaveAttribute('aria-valuenow')
  expect(indicator).not.toHaveAttribute('lines')
})

test('the default placeholder announces loading and forwards its host ref', () => {
  const ref = { current: null }
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="dark">
      <Skeleton ref={ref} testID="preview" />
    </ThestralUIProvider>
  )
  const indicator = view.getByRole('progressbar', { name: 'Loading' })
  expect(indicator).toBe(view.getByTestId('preview'))
  expect(ref.current).toBe(indicator)
  view.unmount()
  expect(ref.current).toBeNull()
})
