import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { render } from '@testing-library/react'
import { test, expect, vi } from 'vitest'
import { RadioGroup } from '@thestralui/radio-group'
import { createRef } from 'react'
import type { ThestralUIElement } from '@thestralui/core'
const config = createThestralUI(getDefaultThestralUIConfig())

test('the forwarded group ref focuses its selected enabled radio', () => {
  const ref = createRef<ThestralUIElement>()
  const page = render(
    <ThestralUIProvider config={config}>
      <RadioGroup defaultValue="selected" ref={ref}>
        <RadioGroup.Item value="first" />
        <RadioGroup.Item value="selected" />
      </RadioGroup>
    </ThestralUIProvider>
  )
  ref.current?.focus()
  expect(document.activeElement).toBe(page.getAllByRole('radio')[1])
})
