import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('an explicit reading direction reaches the root layout', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" dir="rtl" testID="rtl" />
    </ThestralUIProvider>
  )
  expect(page.getByTestId('rtl').dir).toBe('rtl')
})
